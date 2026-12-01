import api from "../../../axios/config.axios";
import { ROTA } from "../../../router/url";
import type { SubmissaoPayload } from "../type/Inscricao";

export const apiPostInscricao = async (idConcurso: number, telefoneContato: string) => {
    const response = await api.post(`${ROTA.CONCURSO.POR_ID}${idConcurso}/enrollments`, { telefoneContato });
    return response;
}

// Retorna dados = null quando o participante ainda não está inscrito
export const apiGetMinhaInscricao = async (idConcurso: number) => {
    const response = await api.get(`${ROTA.CONCURSO.POR_ID}${idConcurso}/enrollments/me`);
    return response;
}

export const apiPostSubmissao = async (idInscricao: number | string, payload: SubmissaoPayload) => {
    const response = await api.post(`${ROTA.CONCURSO.POR_ID}enrollments/${idInscricao}/submissions`, payload);
    return response;
}
