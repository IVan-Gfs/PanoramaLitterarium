// services/entities/obra/type/obras.ts

export type SituacaoObra = "PENDENTE" | "APROVADA" | "DESCLASSIFICADA";

export type SituacaoFiltro = "TODAS" | SituacaoObra;

export interface AutorObra {
    id: number;
    nome: string;
    pseudonimo?: string | null;
    email?: string | null;
    telefone?: string | null;
}

export interface ObraTriagem {
    id: number; // id da SUBMISSÃO
    obraId?: number;
    titulo: string;
    situacao: SituacaoObra;
    motivoDesclassificacao?: string | null;
    categoria?: CategoriaObra;
    autor?: AutorObra;
    dataEnvio?: string;
}
export interface ConteudoObra {
    id: number;
    titulo: string;
    texto: string;
}

export interface CategoriaObra {
    id: number;
    nome: string;
}



export interface ObraPaginado {
    dados: {
        content: ObraTriagem[];
        page: number;
        pageSize: number;
        totalPages: number;
        totalElements: number;
    };
}

export interface ResumoTriagem {
    total: number;
    aprovadas: number;
    desclassificadas: number;
    pendentes: number;
}

export type AcaoTriagem = "APROVAR" | "DESCLASSIFICAR" | "CONCLUIR";

export interface AcaoPendente {
    tipo: AcaoTriagem;
    obra?: ObraTriagem;
}

export const OPCOES_SITUACAO: { value: SituacaoFiltro; label: string }[] = [
    { value: "TODAS", label: "Todas" },
    { value: "PENDENTE", label: "Pendentes" },
    { value: "APROVADA", label: "Aprovadas" },
    { value: "DESCLASSIFICADA", label: "Desclassificadas" },
];

export const OPCOES_ORDENACAO_OBRA = [
    { key: "titulo-asc", label: "Título A-Z", orderBy: "titulo", order: "asc" },
    { key: "titulo-desc", label: "Título Z-A", orderBy: "titulo", order: "desc" },
    { key: "recentes", label: "Mais recentes", orderBy: "dataEnvio", order: "desc" },
    { key: "antigas", label: "Mais antigas", orderBy: "dataEnvio", order: "asc" },
] as const;

export type OrdenacaoObraKey = (typeof OPCOES_ORDENACAO_OBRA)[number]["key"];

export const ROTULO_SITUACAO: Record<SituacaoObra, string> = {
    PENDENTE: "PENDENTE",
    APROVADA: "APROVADA",
    DESCLASSIFICADA: "DESCLASSIFICADA",
};