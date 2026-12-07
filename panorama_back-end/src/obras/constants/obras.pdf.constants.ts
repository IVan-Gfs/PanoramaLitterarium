import { Prisma, StatusConcurso } from '@prisma/client';

// Anonimização: o autor só é revelado quando o concurso está nestes status
export const STATUS_CONCURSO_AUTORIA_VISIVEL: StatusConcurso[] = [
  StatusConcurso.ENCERRADO,
];

export function autorEstaVisivel(status?: string | null): boolean {
  return !!status && STATUS_CONCURSO_AUTORIA_VISIVEL.includes(status as StatusConcurso);
}

// Tudo que o PDF precisa em uma única query
export const SELECT_PDF = Prisma.validator<Prisma.SubmissaoSelect>()({
  id: true,
  status: true,
  motivoDesclassificacao: true,
  triadoEm: true,
  categoria: { select: { nome: true } },
  obra: {
    select: {
      titulo: true,
      texto: true,
      participante: {
        select: {
          pseudonimo: true,
          perfil: {
            select: {
              nome: true,
              tel: true,
              usuario: { select: { email: true } },
            },
          },
        },
      },
    },
  },
  inscricao: {
    select: { concurso: { select: { titulo: true, status: true } } },
  },
});