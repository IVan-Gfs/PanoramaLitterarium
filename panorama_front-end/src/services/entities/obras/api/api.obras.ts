// services/entities/obras/api/api.obras.ts

import api from "../../../axios/config.axios";
import { ROTA } from "../../../router/url";
import type { SituacaoObra } from "../types/Obras";

export interface SearchParams {
    page?: number;
    pageSize?: number;
    props?: string;
    order?: string;
    orderBy?: string;
    searchTerm?: string;
    filters?: string;
    concursoId?: number;
}

// O backend pode devolver { dados: ... } (interceptor) ou o objeto direto.
export function extrairDados<T>(response: { data: any }): T {
    return (response.data?.dados ?? response.data) as T;
}

// ROTA.TRIAGEM precisa ser `rotaSistema(OBRAS.TRIAGEM)` em router/url.ts
const BASE = ROTA.TRIAGEM.BASE;

// Lista paginada de obras (submissões) do concurso
export const apiGetObras = async (idConcurso: number, params?: SearchParams) => {
    const response = await api.get(BASE, {
        params: { ...params, concursoId: idConcurso },
    });
    return response;
};

// Totais dos cards: { total, aprovadas, desclassificadas, pendentes }
export const apiGetResumoTriagem = async (idConcurso: number) => {
    const response = await api.get(`${BASE}/summary`, {
        params: { concursoId: idConcurso },
    });
    return response;
};

// Aprova ou desclassifica. O id é o da SUBMISSÃO (o `id` de cada linha da listagem).
export const apiPatchObraSituacao = async (
    idSubmissao: number,
    situacao: Exclude<SituacaoObra, "PENDENTE">,
    motivo?: string,
) => {
    const response = await api.patch(`${BASE}/${idSubmissao}`, {
        situacao,
        ...(motivo ? { motivo } : {}),
    });
    return response;
};

// { id, titulo, texto }
export const apiGetConteudoObra = async (idSubmissao: number) => {
    const response = await api.get(`${BASE}/${idSubmissao}/content`);
    return response;
};

// Várias obras de uma vez (máx. 50): [{ id, titulo, texto }]
export const apiGetConteudosObras = async (idsSubmissao: number[]) => {
    const response = await api.post(`${BASE}/contents`, {
        submissaoIds: idsSubmissao,
    });
    return response;
};

// Conclui a triagem do concurso
export const apiConcluirTriagem = async (idConcurso: number) => {
    const response = await api.post(`${BASE}/contests/${idConcurso}/finish`);
    return response;
};

// PDF de uma obra (blob)
export const apiGetPdfObra = async (idSubmissao: number) => {
    const response = await api.get(`${BASE}/${idSubmissao}/pdf`, { responseType: "blob" });
    return response;
};

// ZIP com os PDFs das obras selecionadas (blob)
export const apiPostZipObras = async (idsSubmissao: number[]) => {
    const response = await api.post(
        `${BASE}/pdf-zip`,
        { submissaoIds: idsSubmissao },
        { responseType: "blob" },
    );
    return response;
};