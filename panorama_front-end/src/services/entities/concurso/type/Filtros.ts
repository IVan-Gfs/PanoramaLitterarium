export type OrdenacaoKey =
    | "recentes"
    | "antigos"
    | "finalizacao_proxima"
    | "finalizacao_distante"
    | "titulo_az"
    | "titulo_za";


export interface OpcaoOrdenacao {
    key: OrdenacaoKey;
    label: string;
    /** Campo enviado ao backend em `props` */
    orderBy: string;
    order: "asc" | "desc";
}


export const OPCOES_ORDENACAO: OpcaoOrdenacao[] = [
    { key: "recentes", label: "Mais recentes", orderBy: "id", order: "desc" },
    { key: "antigos", label: "Mais antigos", orderBy: "id", order: "asc" },
    { key: "finalizacao_proxima", label: "Finalização mais próxima", orderBy: "dataFinalizacao", order: "asc" },
    { key: "finalizacao_distante", label: "Finalização mais distante", orderBy: "dataFinalizacao", order: "desc" },
    { key: "titulo_az", label: "Título (A-Z)", orderBy: "titulo", order: "asc" },
    { key: "titulo_za", label: "Título (Z-A)", orderBy: "titulo", order: "desc" },
];

export type StatusFiltro =
    | "TODOS"
    | "RASCUNHO"
    | "PUBLICADO"
    | "PAUSADO"
    | "CANCELADO"
    | "ENCERRADO";

export interface ConcursoFilters {
    gratuito?: boolean;
    premioEmDinheiro?: boolean;
    status?: StatusFiltro;
}


export const OPCOES_STATUS: { value: StatusFiltro; label: string }[] = [
    { value: "TODOS", label: "Todos os status" },
    { value: "RASCUNHO", label: "Rascunho" },
    { value: "PUBLICADO", label: "Publicado" },
    { value: "PAUSADO", label: "Pausado" },
    { value: "CANCELADO", label: "Cancelado" },
    { value: "ENCERRADO", label: "Encerrado" },
];