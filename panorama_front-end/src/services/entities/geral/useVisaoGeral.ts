import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { ROTA } from "../../router/url";
import { apiVisaoGeral } from "../../views/views.api";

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


export function useVisaoGeral() {
  const [data, setData] = useState<VisaoGeralResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchVisaoGeral = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await apiVisaoGeral();

      console.log("chegou a chamada:", response); // Log the response data for debugging
      setData(response);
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
