import { Prisma, SubmissaoStatus } from '@prisma/client';
import { SELECT_PDF, STATUS_CONCURSO_AUTORIA_VISIVEL } from '../constants/obras.pdf.constants';
import type { DadosPdfObra } from '../services/obras.pdf.renderer';

export type SubmissaoPdf = Prisma.SubmissaoGetPayload<{ select: typeof SELECT_PDF }>;

const ROTULO_STATUS: Record<SubmissaoStatus, string> = {
  PENDENTE: 'Pendente',
  APROVADA: 'Aprovada',
  DESCLASSIFICADA: 'Desclassificada',
};

const formatadorData = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

export function slug(texto: string, max = 60): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
    .replace(/-+$/, '');
}

export function nomeArquivoPdf(titulo: string, id: number | bigint): string {
  return `${slug(titulo) || 'obra'}-${id}.pdf`;
}

// O autor só entra nos dados se o concurso estiver encerrado:
// o renderizador não consegue vazar o que nunca recebeu.
export function toDadosPdf(submissao: SubmissaoPdf, geradoEm: Date): DadosPdfObra {
  const concurso = submissao.inscricao.concurso;
  const autorVisivel =
    !!concurso.status && STATUS_CONCURSO_AUTORIA_VISIVEL.includes(concurso.status);

  const perfil = submissao.obra.participante?.perfil;

  return {
    titulo: submissao.obra.titulo ?? '(Sem título)',
    texto: submissao.obra.texto ?? '',
    categoria: submissao.categoria.nome,
    situacaoChave: submissao.status,
    motivoDesclassificacao: submissao.motivoDesclassificacao ?? undefined,
    triadoEm: submissao.triadoEm ? formatadorData.format(submissao.triadoEm) : undefined,
    situacao: ROTULO_STATUS[submissao.status],
    concurso: concurso.titulo ?? '',
    geradoEm: formatadorData.format(geradoEm),
    autorVisivel,
    autor:
      autorVisivel && perfil
        ? {
            nome: perfil.nome,
            pseudonimo: submissao.obra.participante?.pseudonimo ?? null,
            email: perfil.usuario.email,
            telefone: perfil.tel ?? null,
          }
        : undefined,
  };
}