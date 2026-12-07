import { Prisma } from '@prisma/client';
import { INCLUDE_TRIAGEM } from '../constants/obras.constants';

export type SubmissaoTriagem = Prisma.SubmissaoGetPayload<{
  include: typeof INCLUDE_TRIAGEM;
}>;

// BigInt não serializa em JSON: convertemos para number aqui.
// O `id` devolvido é o da SUBMISSÃO (é nele que vive o status da triagem).
// `autorVisivel` vem do status do concurso: enquanto for false, o autor NÃO sai da API.
export function toObraTriagem(submissao: SubmissaoTriagem, autorVisivel: boolean) {
  const perfil = submissao.obra.participante?.perfil;

  return {
    id: Number(submissao.id),
    obraId: Number(submissao.obra.id),
    titulo: submissao.obra.titulo ?? '(Sem título)',
    situacao: submissao.status,
    motivoDesclassificacao: submissao.motivoDesclassificacao ?? null,
    dataEnvio: submissao.createdAt.toISOString(),
    categoria: {
      id: Number(submissao.categoria.id),
      nome: submissao.categoria.nome,
    },
    autorVisivel,
    autor:
      autorVisivel && perfil
        ? {
            id: Number(perfil.id),
            nome: perfil.nome,
            pseudonimo: submissao.obra.participante?.pseudonimo ?? null,
            email: perfil.usuario.email,
            telefone: perfil.tel ?? null,
          }
        : undefined,
  };
}

export function toConteudoObra(submissao: {
  id: bigint;
  obra: { titulo: string | null; texto: string | null };
}) {
  return {
    id: Number(submissao.id),
    titulo: submissao.obra.titulo ?? '(Sem título)',
    texto: submissao.obra.texto ?? '',
  };
}

export function toResumoTriagem(
  grupos: { status: string; _count: { _all: number } }[],
) {
  const contar = (status: string) =>
    grupos.find((g) => g.status === status)?._count._all ?? 0;

  const aprovadas = contar('APROVADA');
  const desclassificadas = contar('DESCLASSIFICADA');
  const pendentes = contar('PENDENTE');

  return {
    total: aprovadas + desclassificadas + pendentes,
    aprovadas,
    desclassificadas,
    pendentes,
  };
}