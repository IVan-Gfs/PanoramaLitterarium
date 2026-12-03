import api from "../../../axios/config.axios";
import { ROTA } from "../../../router/url";
import type { ConcursoCreate } from "../type/Concurso";

export interface SearchParams {
    page?: number;
    pageSize?: number;
    props?: string;
    order?: string;
    orderBy?: string;
    searchTerm?: string;
    filters?: string;
}

export const apiGetConcursos = async (url: string, params: SearchParams) =>{
    const response = await api.get(url, {params});
    return response;
}

export const apiGetConcursoById = async (idConcurso: number) => {
    const response = await api.get(ROTA.CONCURSO.POR_ID + idConcurso);
    return response;
}

export const apiPostConcurso = async (data: ConcursoCreate) => {
    const response = await api.post(ROTA.CONCURSO.CRIAR, data);
    return response;
};

export const apiPatchConcurso = async (idConcurso: number, data: any) => {
    const response = await api.patch(ROTA.CONCURSO.ATUALIZAR + idConcurso, data)
    return response;
}

export const apiDeleteConcurso = async (idConcurso: number) => {
    await api.delete(ROTA.CONCURSO.EXCLUIR + idConcurso)
}