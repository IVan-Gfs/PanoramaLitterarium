import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { StatusConcurso, SubmissaoStatus } from "@prisma/client";

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async obterVisaoGeral(usuarioIdString: string) {
    let usuarioId: bigint;

    try {
      usuarioId = BigInt(usuarioIdString);
    } catch {
      throw new ForbiddenException("Identificador de usuário inválido.");
    }

    // A organização é obtida pelo usuário autenticado; não recebemos organizacaoId do frontend.
    const perfil = await this.prisma.perfil.findUnique({
      where: { usuarioId },
      select: {
        organizacao: {
          select: { id: true },
        },
      },
    });

    if (!perfil) {
      throw new NotFoundException("Perfil do usuário não encontrado.");
    }

    const organizacaoId = perfil.organizacao?.id;

    if (!organizacaoId) {
      throw new ForbiddenException("O usuário autenticado não pertence a uma organização.");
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
        },
      }),
      this.prisma.concurso.findMany({
        where: {
          ...concursoPublicadoWhere,
          dataFinalizacao: { gte: hoje },
        },
        orderBy: { dataFinalizacao: "asc" },
        take: 3,
        select: {
          id: true,
          titulo: true,
          dataFinalizacao: true,
        },
      }),
    ]);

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
        dataFinalizacao: concurso.dataFinalizacao?.toISOString() ?? null,
      })),
      proximosPrazos: prazos
        .filter((concurso) => concurso.dataFinalizacao !== null)
        .map((concurso) => ({
          concursoId: concurso.id.toString(),
          titulo: concurso.titulo
            ? `Finalização: ${concurso.titulo}`
            : "Finalização de concurso",
          data: concurso.dataFinalizacao!.toISOString(),
        })),
    };
  }

  private statusLabel(status: StatusConcurso): string {
    const labels: Record<StatusConcurso, string> = {
      RASCUNHO: "Rascunho",
      PUBLICADO: "Publicado",
      PAUSADO: "Pausado",
      ENCERRADO: "Encerrado",
      CANCELADO: "Cancelado",
    };

    return labels[status] ?? status;
  }
}
