
export interface ParticipanteInscricao {
    nome: string;
    cpf: string;
    tel: string;
    pseudonimo: string;
    email: string;
}

export interface SubmissaoInscricao {
    id: string;
    status?: string;
    categoria?: {
        id: number | string;
        nome?: string;
    };
    obra?: {
        id: string;
        titulo?: string | null;
        tema?: string | null;
        texto?: string | null;
    };
}

export interface InscricaoResponse {
    id: string;
    concursoId?: string;
    status: string;
    statusPagamento?: string;
    telefoneContato?: string | null;
    participante?: ParticipanteInscricao;
    submissao?: SubmissaoInscricao[];
}

export interface ObraInscricaoPayload {
    titulo: string;
    texto: string;
    categoriaId: number;
    tema?: string;
}

export interface InscricaoPayload {
    nome: string;
    cpf: string;
    telefoneContato: string;
    pseudonimo: string;
    obras: ObraInscricaoPayload[];
}
