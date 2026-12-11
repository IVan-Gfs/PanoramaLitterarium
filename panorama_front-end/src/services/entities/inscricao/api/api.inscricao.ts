
import api from "../../../axios/config.axios";
import { ROTA } from "../../../router/url";
import type { InscricaoPayload } from "../type/Inscricao";

export const apiPostInscricao = async (
    idConcurso: number,
    payload: InscricaoPayload
) => {
    return api.post(
        `${ROTA.CONCURSO.POR_ID}${idConcurso}/enrollments`,
        payload
    );
};

export const apiGetMinhaInscricao = async (idConcurso: number) => {
    return api.get(
        `${ROTA.CONCURSO.POR_ID}${idConcurso}/enrollments/me`
    );
};
