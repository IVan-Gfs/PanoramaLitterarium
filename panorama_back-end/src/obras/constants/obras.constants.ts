import { InscricaoStatus, Prisma, StatusConcurso } from '@prisma/client';

// Status do concurso em que a triagem é permitida
export const STATUS_CONCURSO_TRIAGEM: StatusConcurso[] = [
  StatusConcurso.PUBLICADO,
  StatusConcurso.PAUSADO,
  StatusConcurso.ENCERRADO,
];

// Só obras de inscrições confirmadas entram na triagem
export const STATUS_INSCRICAO_TRIAGEM = InscricaoStatus.CONFIRMADA;

export const PAGE_SIZE_PADRAO = 10;
export const PAGE_SIZE_MAXIMO = 100;
export const MAX_OBRAS_DOWNLOAD = 50;

// Campos de ordenação aceitos (o front envia "titulo" ou "dataEnvio")
export const CAMPOS_ORDENACAO = ['titulo', 'dataEnvio'] as const;
export type CampoOrdenacao = (typeof CAMPOS_ORDENACAO)[number];

export const ORDENACAO_TRIAGEM: Record<
  CampoOrdenacao,
  (dir: Prisma.SortOrder) => Prisma.SubmissaoOrderByWithRelationInput
> = {
  titulo: (dir) => ({ obra: { titulo: dir } }),
  dataEnvio: (dir) => ({ createdAt: dir }),
};

// Tudo que a tela de triagem precisa em uma única query
export const INCLUDE_TRIAGEM = Prisma.validator<Prisma.SubmissaoInclude>()({
  categoria: { select: { id: true, nome: true } },
  obra: {
    select: {
      id: true,
      titulo: true,
      participante: {
        select: {
          pseudonimo: true,
          perfil: {
            select: {
              id: true,
              nome: true,
              tel: true,
              usuario: { select: { email: true } },
            },
          },
        },
      },
    },
  },
});