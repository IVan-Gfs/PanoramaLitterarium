
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, SubmissaoStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
  INCLUDE_TRIAGEM,
  ORDENACAO_TRIAGEM,
  STATUS_CONCURSO_TRIAGEM,
  STATUS_INSCRICAO_TRIAGEM,
} from '../constants/obras.constants';
import { AtualizarSituacaoDto } from '../dto/atualizar.situacao.dto';
import {
  ListarObrasTriagemDto,
  parseFiltrosTriagem,
} from '../dto/listagem.obras.dto';
import {
  toConteudoObra,
  toObraTriagem,
  toResumoTriagem,
} from '../mapper/obras.mapper';

interface ConcursoTriagem {
  id: bigint;
  status: string | null;
  prazoInscricao: Date | null;
  triagemConcluidaEm: Date | null;
}

@Injectable()
export class ObrasTriagemService {
  constructor(private readonly prisma: PrismaService) {}

  // ---------- Helpers ----------

  private async buscarConcurso(
    concursoId: bigint,
    organizacaoId: bigint,
  ): Promise<ConcursoTriagem> {
    const concurso = await this.prisma.concurso.findFirst({
      where: { id: concursoId, organizacaoId },
      select: {
        id: true,
        status: true,
        prazoInscricao: true,
        triagemConcluidaEm: true,
      },
    });

    if (!concurso) {
      throw new NotFoundException('Concurso não encontrado.');
    }

    return concurso;
  }

  // O autor só pode ser identificado quando o concurso estiver encerrado.
  private autorVisivel(concurso: ConcursoTriagem): boolean {
    return concurso.status === 'ENCERRADO';
  }

  private whereBase(
    concursoId: bigint,
    organizacaoId: bigint,
  ): Prisma.SubmissaoWhereInput {
    return {
      inscricao: {
        concursoId,
        status: STATUS_INSCRICAO_TRIAGEM,
        concurso: { organizacaoId },
      },
    };
  }

  private validarTriagemAberta(concurso: ConcursoTriagem) {
    if (
      !concurso.status ||
      !STATUS_CONCURSO_TRIAGEM.includes(concurso.status as never)
    ) {
      throw new ConflictException(
        'O concurso não está em uma fase que permita triagem.',
      );
    }

    if (concurso.triagemConcluidaEm) {
      throw new ConflictException(
        'A triagem deste concurso já foi concluída.',
      );
    }
  }

  // ---------- Listagem ----------

  async listar(dto: ListarObrasTriagemDto, organizacaoId: bigint) {
    const filtros = parseFiltrosTriagem(dto.filters, dto.concursoId);
    const concursoId = BigInt(filtros.concursoId);

    const concurso = await this.buscarConcurso(
      concursoId,
      organizacaoId,
    );

    const autorVisivel = this.autorVisivel(concurso);
    const termo = dto.searchTerm?.trim();

    const where: Prisma.SubmissaoWhereInput = {
      ...this.whereBase(concursoId, organizacaoId),
      ...(filtros.situacao ? { status: filtros.situacao } : {}),
      ...(filtros.categoriaId
        ? { categoriaId: BigInt(filtros.categoriaId) }
        : {}),
      ...(termo ? { obra: { titulo: { contains: termo } } } : {}),
    };

    const ordem = ORDENACAO_TRIAGEM[dto.orderBy](dto.order);

    const [totalElements, registros] = await this.prisma.$transaction([
      this.prisma.submissao.count({ where }),
      this.prisma.submissao.findMany({
        where,
        include: INCLUDE_TRIAGEM,
        orderBy: [ordem, { id: 'asc' }],
        skip: (dto.page - 1) * dto.pageSize,
        take: dto.pageSize,
      }),
    ]);

    return {
      content: registros.map((submissao) =>
        toObraTriagem(submissao, autorVisivel),
      ),
      page: dto.page,
      pageSize: dto.pageSize,
      totalPages: Math.ceil(totalElements / dto.pageSize),
      totalElements,
    };
  }

  // ---------- Resumo ----------

  async resumo(concursoIdNumero: number, organizacaoId: bigint) {
    const concursoId = BigInt(concursoIdNumero);

    await this.buscarConcurso(concursoId, organizacaoId);

    const grupos = await this.prisma.submissao.groupBy({
      by: ['status'],
      where: this.whereBase(concursoId, organizacaoId),
      _count: { _all: true },
    });

    return toResumoTriagem(grupos);
  }

  // ---------- Aprovar / desclassificar ----------

  async atualizarSituacao(
    submissaoIdNumero: number,
    dto: AtualizarSituacaoDto,
    organizacaoId: bigint,
  ) {
    const submissao = await this.prisma.submissao.findFirst({
      where: {
        id: BigInt(submissaoIdNumero),
        inscricao: {
          status: STATUS_INSCRICAO_TRIAGEM,
          concurso: { organizacaoId },
        },
      },
      select: {
        id: true,
        inscricao: {
          select: {
            concurso: {
              select: {
                id: true,
                status: true,
                prazoInscricao: true,
                triagemConcluidaEm: true,
              },
            },
          },
        },
      },
    });

    if (!submissao) {
      throw new NotFoundException('Obra não encontrada.');
    }

    const concurso = submissao.inscricao.concurso;

    this.validarTriagemAberta(concurso);

    const autorVisivel = this.autorVisivel(concurso);

    const atualizada = await this.prisma.submissao.update({
      where: { id: submissao.id },
      data: {
        status: dto.situacao,
        motivoDesclassificacao:
          dto.situacao === SubmissaoStatus.DESCLASSIFICADA
            ? dto.motivo?.trim() || null
            : null,
        triadoEm: new Date(),
      },
      include: INCLUDE_TRIAGEM,
    });

    return toObraTriagem(atualizada, autorVisivel);
  }

  // ---------- Conteúdo da obra ----------

  async conteudo(submissaoIdNumero: number, organizacaoId: bigint) {
    const submissao = await this.prisma.submissao.findFirst({
      where: {
        id: BigInt(submissaoIdNumero),
        inscricao: { concurso: { organizacaoId } },
      },
      select: {
        id: true,
        obra: { select: { titulo: true, texto: true } },
      },
    });

    if (!submissao) {
      throw new NotFoundException('Obra não encontrada.');
    }

    return toConteudoObra(submissao);
  }

  async conteudos(submissaoIds: number[], organizacaoId: bigint) {
    const ids = [...new Set(submissaoIds)].map((id) => BigInt(id));

    const submissoes = await this.prisma.submissao.findMany({
      where: {
        id: { in: ids },
        inscricao: { concurso: { organizacaoId } },
      },
      select: {
        id: true,
        obra: { select: { titulo: true, texto: true } },
      },
    });

    return submissoes.map(toConteudoObra);
  }

  // ---------- Concluir triagem ----------

  async concluir(concursoIdNumero: number, organizacaoId: bigint) {
    const concursoId = BigInt(concursoIdNumero);

    const concurso = await this.buscarConcurso(
      concursoId,
      organizacaoId,
    );

    this.validarTriagemAberta(concurso);

    if (concurso.prazoInscricao && concurso.prazoInscricao > new Date()) {
      throw new BadRequestException(
        'Só é possível concluir a triagem após o fim do prazo de inscrição.',
      );
    }

    await this.prisma.$transaction(async (tx) => {
      const where = this.whereBase(concursoId, organizacaoId);

      const [total, pendentes] = await Promise.all([
        tx.submissao.count({ where }),
        tx.submissao.count({
          where: {
            ...where,
            status: SubmissaoStatus.PENDENTE,
          },
        }),
      ]);

      if (total === 0) {
        throw new BadRequestException(
          'Não há obras para concluir a triagem.',
        );
      }

      if (pendentes > 0) {
        throw new BadRequestException(
          `Ainda existem ${pendentes} obra(s) pendente(s) de revisão.`,
        );
      }

      await tx.concurso.update({
        where: { id: concursoId },
        data: { triagemConcluidaEm: new Date() },
      });
    });

    return { concluida: true };
  }
}
