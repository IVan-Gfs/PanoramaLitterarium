export interface SubmissaoInscricao {
    id: string;
    categoria?: { id: number | string; nome?: string };
}

export interface InscricaoResponse {
    id: string;
    concursoId?: string;
    status: string;
    statusPagamento?: string;
    telefoneContato?: string | null;
    submissao?: SubmissaoInscricao[];
}

export interface SubmissaoPayload {
    texto: string;
    categoriaId: number;
    titulo?: string;
    tema?: string;
}
