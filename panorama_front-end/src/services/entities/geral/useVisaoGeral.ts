import { useCallback, useEffect, useState } from "react";
import axios from "axios";

export type ConcursoResumo = {
  id: string;
  titulo: string | null;
  imgCapa: string | null;
  status: string;
  statusLabel: string;
  dataFinalizacao: string | null;
};

export type PrazoResumo = {
  concursoId: string;
  titulo: string;
  data: string;
};

export type VisaoGeralResponse = {
  indicadores: {
    concursosAtivos: number;
    obrasRecebidas: number;
    triagemPendente: number;
  };
  concursos: ConcursoResumo[];
  proximosPrazos: PrazoResumo[];
};

const API_URL = "/panorama-litterarium/api/v1/dashboard/visao-geral";

export function useVisaoGeral() {
  const [data, setData] = useState<VisaoGeralResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchVisaoGeral = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await axios.get<VisaoGeralResponse>(API_URL, {
        withCredentials: true,
      });
      setData(response.data);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message ||
            "Não foi possível carregar as informações da visão geral."
        );
      } else {
        setError("Ocorreu um erro inesperado ao carregar a visão geral.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchVisaoGeral();
  }, [fetchVisaoGeral]);

  return {
    data,
    loading,
    error,
    refetch: fetchVisaoGeral,
  };
}
