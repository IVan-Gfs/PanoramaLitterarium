import api from "../../../axios/config.axios"
import { ROTA } from "../../../router/url";

export interface SearchParams {
    page?: number;
    pageSize?: number;
    props?: string;
    order?: string;
    search?: string;
}

export const apiGetCategoria = async (url: string /*params: SearchParams*/) =>{
    const response = await api.get(url/*, {params}*/);
    return response;
}

export const apiGetCategoriaConcurso = async (idConcurso: number) =>{
    const response = await api.get(ROTA.CATEGORIA.BASE+`/contests/${idConcurso}`);
    return response;
}