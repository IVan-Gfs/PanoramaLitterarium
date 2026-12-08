import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { StatusConcurso, SubmissaoStatus } from "@prisma/client";

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) { }

  async obterVisaoGeral(organizacaoIdString: string) {
    let organizacaoId: bigint;

    try {
      organizacaoId = BigInt(organizacaoIdString);
    } catch {
      throw new ForbiddenException("Identificador de organização inválido.");
    }


    const concursoPublicadoWhere = {
      organizacaoId,
      status: StatusConcurso.PUBLICADO,
    };

    const hoje = new Date();

    const [
      concursosAtivos,
      obrasRecebidas,
      triagemPendente,
      concursos,
      prazos,
    ] = await this.prisma.$transaction([
      this.prisma.concurso.count({
        where: concursoPublicadoWhere,
      }),
      this.prisma.submissao.count({
        where: {
          inscricao: {
            is: {
              concurso: {
                is: concursoPublicadoWhere,
              },
            },
          },
        },
      }),
      this.prisma.submissao.count({
        where: {
          status: SubmissaoStatus.PENDENTE,
          inscricao: {
            is: {
              concurso: {
                is: concursoPublicadoWhere,
              },
            },
          },
        },
      }),
      this.prisma.concurso.findMany({
        where: concursoPublicadoWhere,
        orderBy: [
          { dataFinalizacao: "asc" },
          { createdAt: "desc" },
        ],
        take: 3,
        select: {
          id: true,
          titulo: true,
          imgCapa: true,
          status: true,
          dataFinalizacao: true,
          etapaAtual: true,
        },
      }),
      this.prisma.concurso.findMany({
        where: {
          ...concursoPublicadoWhere,
          OR: [
            { prazoInscricao: { gte: hoje } },
            { dataFinalizacao: { gte: hoje } },
          ],
        },
        select: {
          id: true,
          titulo: true,
          prazoInscricao: true,
          dataFinalizacao: true,
        },
      }),
    ]);
  
    console.log(prazos)
    return {
      indicadores: {
        concursosAtivos,
        obrasRecebidas,
        triagemPendente,
      },
      concursos: concursos.map((concurso) => ({
        id: concurso.id.toString(),
        titulo: concurso.titulo,
        imgCapa: concurso.imgCapa,
        status: concurso.status,
        statusLabel: this.statusLabel(concurso.etapaAtual),
        dataFinalizacao: concurso.dataFinalizacao?.toISOString() ?? null,
      })),
      proximosPrazos: prazos
        .flatMap((concurso) => {
          const eventos = [];

          if (concurso.prazoInscricao && concurso.prazoInscricao >= hoje) {
            eventos.push({
              concursoId: concurso.id.toString(),
              titulo: `Encerramento das inscrições: ${concurso.titulo}`,
              tipo: "ENCERRAMENTO_INSCRICOES",
              data: concurso.prazoInscricao.toISOString(),
            });
          }

          if (concurso.dataFinalizacao && concurso.dataFinalizacao >= hoje) {
            eventos.push({
              concursoId: concurso.id.toString(),
              titulo: `Finalização: ${concurso.titulo}`,
              tipo: "FINALIZACAO",
              data: concurso.dataFinalizacao.toISOString(),
            });
          }

          return eventos;
        })
        .sort((a, b) => a.data.localeCompare(b.data))
        .slice(0, 5),
    };
  }

  private statusLabel(etapaConcurso: number | null): string {

    if (etapaConcurso === 1) {
      return "INCRIÇÕES ABERTAS";
    } else if (etapaConcurso === 2) {
      return "TRIAGEM EM ANDAMENTO";
    } else if (etapaConcurso === 3) {
      return "SELEÇÃO/AVALIAÇÃO";
    } else if (etapaConcurso === 4) {
      return "CONCURSO FINALIZADO";
    } else {
      return "";
    }

  }
}
