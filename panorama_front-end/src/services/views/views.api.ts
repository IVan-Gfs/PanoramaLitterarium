import api from "../axios/config.axios";
import { ROTA } from "../router/url";

export async function apiVisaoGeral() {
  const response = await api.get(ROTA.DASHBOARD.BASE+'/visao-geral')
  return response.data;
}