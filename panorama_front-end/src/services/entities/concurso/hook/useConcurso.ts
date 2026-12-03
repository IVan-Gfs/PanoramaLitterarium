import { useCallback, useEffect, useState } from "react";
import type { ConcursoOrganizacao, ConcursoOrganizacaoPaginado } from "../type/Concurso";
import { apiDeleteConcurso, apiGetConcursos, apiPatchConcurso, type SearchParams } from "../api/api.concurso";
import { ROTA } from "../../../router/url";
import {
    OPCOES_ORDENACAO,
    type ConcursoFilters,
    type OrdenacaoKey,
} from "../type/Filtros.ts";

export const useConcurso = () => {
    const [concursos, setConcursos] = useState<ConcursoOrganizacao[]>([]);
    const [loading, setLoading] = useState<boolean>(true);

    //Paginação
    const [currentPage, setCurrentPage] = useState<number>(1);

    const [pageSize, setPageSize] = useState<number>(6);

    const [totalPages, setTotalPages] = useState<number>(0);

    const [totalElements, setTotalElements] = useState<number>(0);

    //Filtragem
    const [searchTerm, setSearchTerm] = useState<string>("");

    const [filters, setFilters] = useState<ConcursoFilters>({});

    const [props, setProps] = useState<string>("titulo")

    const [ordenacao, setOrdenacao] = useState<OrdenacaoKey>("recentes");

    // Campo e direção derivados da opção de ordenação escolhida
    let { orderBy, order } =
        OPCOES_ORDENACAO.find((o) => o.key === ordenacao) ?? OPCOES_ORDENACAO[0];

    const [concursoParaExcluir, setConcursoParaExcluir] = useState<ConcursoOrganizacao | null>(null);

    // Cancelamento
    const [concursoParaCancelar, setConcursoParaCancelar] = useState<ConcursoOrganizacao | null>(null);
    const [cancelando, setCancelando] = useState<boolean>(false);



    const atualizarConcurso = useCallback(
        async (
            payload: Partial<ConcursoOrganizacao>,
            id: number
        ): Promise<ConcursoOrganizacao | null> => {
            try {
                const response = await apiPatchConcurso(id, payload);
                return response.data.dados;
            } catch (error) {
                console.error("Erro ao atualizar concurso", error);
                return null;
            }
        }

        , [])

    const deletarConcurso = useCallback(
        async (id: number): Promise<Boolean> => {
            try {
                await apiDeleteConcurso(id);
                return true;
            } catch (error) {
                console.error("Erro ao deletar concurso", error);
                return false;
            }
        }
        , [])
    const buscarConcurso = useCallback(
        async (
            params: SearchParams
        ): Promise<ConcursoOrganizacaoPaginado | null> => {
            try {
                const response = await apiGetConcursos(ROTA.CONCURSO.LISTAR + '/organization', params);
                return response.data;
            } catch (error) {
                console.error(
                    "Erro ao buscar Concurso:",
                    error
                );

                return null;
            }

        }
        , [])

    const fetchConcursos = useCallback(async () => {

        setLoading(true);

        try {

            const activeFilters = Object.fromEntries(
                Object.entries(filters).filter(
                    ([, value]) => value !== undefined && value !== null && value !== ""
                )
            );
            const params: SearchParams = {
                page: currentPage,
                pageSize,
                props,
                orderBy,
                order,
                ...(searchTerm && { searchTerm }),
                ...(Object.keys(activeFilters).length > 0 && {
                    filters: JSON.stringify(activeFilters)
                }),
            };

            const data = await buscarConcurso(params);

            if (data) {

                const {
                    content,
                    page,
                    pageSize: responsePageSize,
                    totalPages,
                    totalElements,
                } = data.dados;

                setConcursos(content);
                setCurrentPage(page);
                setPageSize(responsePageSize);
                setTotalPages(totalPages);
                setTotalElements(totalElements);
            }
        } catch (error) {
            console.error("Erro ao carregar concursos:", error);
        } finally {
            setLoading(false);
        }

    }, [
        currentPage,
        pageSize,
        orderBy,
        props,
        order,
        searchTerm,
        filters,
        buscarConcurso,
    ]);

    useEffect(() => {
        fetchConcursos();
    }, [fetchConcursos]);

    const handlePageChange = (page: number) => {
        setCurrentPage(page);
    };


    const handlePageSizeChange = (
        event: React.ChangeEvent<HTMLSelectElement>
    ) => {

        const value = Number(event.target.value);

        setPageSize(value);

        setCurrentPage(1);
    };

    const handleTogglePause = async (concurso: ConcursoOrganizacao) => {

        const novoStatus = concurso.status === "PUBLICADO" ? "PAUSADO" : "PUBLICADO"

        const response = await atualizarConcurso({ status: novoStatus }, concurso.id)

        if (response) {
            setConcursos((prev) =>
                prev.map((item) =>
                    item.id === concurso.id
                        ? response
                        : item
                )
            );
        }
    };

    // ---------- Cancelamento (mesma dinâmica da exclusão) ----------

    const handleCancel = async (
        concurso: ConcursoOrganizacao,
        motivo: string
    ) => {

        setCancelando(true);

        const response = await atualizarConcurso(
            { status: "CANCELADO", motivoCancelamento: motivo },
            concurso.id
        );

        setCancelando(false);

        if (!response) return false;

        setConcursos((prev) =>
            prev.map((item) =>
                item.id === concurso.id
                    ? response
                    : item
            )
        );

        return true;
    };

    const handleRequestCancel = (concurso: ConcursoOrganizacao) => {
        setConcursoParaCancelar(concurso);
    };

    const handleCloseCancelModal = () => {
        if (cancelando) return;
        setConcursoParaCancelar(null);
    };

    const handleConfirmCancel = async (motivo: string) => {
        if (!concursoParaCancelar) return false;

        const sucesso = await handleCancel(concursoParaCancelar, motivo);

        if (sucesso) setConcursoParaCancelar(null);

        return sucesso;
    };

    // ---------- Exclusão ----------

    const handleDelete = async (
        concurso: ConcursoOrganizacao
    ) => {

        const sucesso = await deletarConcurso(concurso.id);

        if (!sucesso) return false;

        setConcursos((prev) =>
            prev.filter((item) => item.id !== concurso.id)
        );

        const novoTotal = totalElements - 1;
        setTotalElements(novoTotal);

        const novasPaginas = Math.ceil(novoTotal / pageSize);

        if (currentPage > novasPaginas && novasPaginas > 0) {
            setCurrentPage(novasPaginas);
        }

        return true;

    };
    const handleRequestDelete = (concurso: ConcursoOrganizacao) => {
        setConcursoParaExcluir(concurso);
    };

    const handleCloseDeleteModal = () => {
        setConcursoParaExcluir(null);
    };

    const handleConfirmDelete = async () => {
        if (!concursoParaExcluir) return false;

        const sucesso = await handleDelete(concursoParaExcluir);

        return sucesso;
    };

    // ---------- Pesquisa ----------    
    const handleSearchChange = (
        value: string
    ) => {
        setProps("titulo");
        setSearchTerm(value);
        
        setCurrentPage(1);
    };


    const handleFilterChange = <K extends keyof ConcursoFilters>(
        key: K,
        value: ConcursoFilters[K]
    ) => {
        setFilters((prev) => ({
            ...prev,
            [key]: value === "TODOS" || value === undefined
                ? undefined
                : value,
        }));

        setCurrentPage(1);
    };


    const handleOrdenacaoChange = (value: OrdenacaoKey) => {

        setOrdenacao(value);

        setCurrentPage(1);
    };

    return {
        concursos,
        loading,

        currentPage,
        pageSize,
        totalPages,
        totalElements,
        filters, 

        searchTerm,
        ordenacao,

        handlePageChange,
        handlePageSizeChange,
        handleSearchChange,
        handleOrdenacaoChange,
        handleFilterChange,

        handleTogglePause,
        handleDelete,
        handleRequestDelete,
        handleCloseDeleteModal,
        handleConfirmDelete,
        concursoParaExcluir,

        handleCancel,
        handleRequestCancel,
        handleCloseCancelModal,
        handleConfirmCancel,
        concursoParaCancelar,
        cancelando,

        refetch: fetchConcursos,
    };
}