// services/entities/obras/hook/useTriagem.ts

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ChangeEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {apiGetCategoriaConcurso } from "../../categoria/api/api.categoria";
import { apiGetConcursoById } from "../../concurso/api/api.concurso";
import type { ConcursoOrganizacao } from "../../concurso/type/Concurso";
import {
    apiConcluirTriagem,
    apiGetConteudoObra,
    apiGetPdfObra,
    apiPostZipObras,
    apiGetObras,
    apiGetResumoTriagem,
    apiPatchObraSituacao,
    extrairDados,
    type SearchParams,
} from "../api/api.obras";
import {
    OPCOES_ORDENACAO_OBRA,
    type AcaoPendente,
    type AutorObra,
    type ConteudoObra,
    type ObraPaginado,
    type ObraTriagem,
    type OrdenacaoObraKey,
    type ResumoTriagem,
    type SituacaoFiltro,
    type SituacaoObra,
} from "../types/Obras";

export interface OpcaoCategoria {
    value: string;
    label: string;
}

export interface ObraEmLeitura {
    obra: ObraTriagem;
    texto: string;
}

const MAX_DOWNLOAD = 50; // limite do backend (POST /contents)

// Monta o filtro enviado ao backend (JSON em ?filters=)
function montarFiltros(
    concursoId: number,
    situacao?: SituacaoObra,
    categoriaId?: string,
): string {
    return JSON.stringify({
        concursoId,
        ...(situacao ? { situacao } : {}),
        ...(categoriaId && categoriaId !== "TODAS"
            ? { categoriaId: Number(categoriaId) }
            : {}),
    });
}

function nomeArquivo(titulo: string): string {
    const limpo = titulo.replace(/[\\/:*?"<>|]+/g, "").trim().slice(0, 80);
    return limpo || "obra";
}


function baixarBlob(blob: Blob, nome: string) {
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = nome;
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function useTriagem(concursoId?: string) {
    const id = Number(concursoId);
    const navigate = useNavigate();
    const location = useLocation();

    // O concurso pode vir pelo state da navegação (evita um flash vazio)
    const [concurso, setConcurso] = useState<ConcursoOrganizacao | null>(
        (location.state as { concurso?: ConcursoOrganizacao } | null)?.concurso ?? null,
    );

    const [obras, setObras] = useState<ObraTriagem[]>([]);
    const [loading, setLoading] = useState(true);

    // Paginação
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [totalPages, setTotalPages] = useState(0);
    const [totalElements, setTotalElements] = useState(0);

    // Filtros
    const [searchTerm, setSearchTerm] = useState("");
    const [situacao, setSituacao] = useState<SituacaoFiltro>("PENDENTE");
    const [categoriaId, setCategoriaId] = useState("TODAS");
    const [ordenacao, setOrdenacao] = useState<OrdenacaoObraKey>("titulo-asc");
    const [categorias, setCategorias] = useState<OpcaoCategoria[]>([]);

    // Resumo (cards do topo + barra de progresso)
    const [resumo, setResumo] = useState<ResumoTriagem>({
        total: 0,
        aprovadas: 0,
        desclassificadas: 0,
        pendentes: 0,
    });

    // Seleção (mantida entre páginas)
    const [selecionados, setSelecionados] = useState<number[]>([]);

    // Ações
    const [acaoPendente, setAcaoPendente] = useState<AcaoPendente | null>(null);
    const [executando, setExecutando] = useState(false);
    const [baixando, setBaixando] = useState(false);
    const [autorSelecionado, setAutorSelecionado] = useState<AutorObra | null>(null);
    const [leitura, setLeitura] = useState<ObraEmLeitura | null>(null);
    const [erro, setErro] = useState("");

    const { orderBy, order } =
        OPCOES_ORDENACAO_OBRA.find((o) => o.key === ordenacao) ?? OPCOES_ORDENACAO_OBRA[0];

    // ---------- Concurso ----------

    useEffect(() => {
        if (!id) return;
        let ativo = true;

        async function carregarConcurso() {
            try {
                const response = await apiGetConcursoById(id);
                if (ativo) setConcurso(response.data.dados);
            } catch (e) {
                console.error("Erro ao carregar concurso:", e);
                if (ativo && !concurso) {
                    setErro("Não foi possível carregar os dados do concurso.");
                }
            }
        }

        carregarConcurso();
        return () => {
            ativo = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    // ---------- Categorias (filtro) ----------

    useEffect(() => {
        let ativo = true;

        async function carregarCategorias() {
            try {
                const resposta = await apiGetCategoriaConcurso(id);
                let dados: any = resposta.data?.dados ?? resposta.data;

                for (let i = 0; i < 3 && dados && !Array.isArray(dados); i++) {
                    dados = dados.data ?? dados.resultado ?? dados.items ?? dados.content;
                }

                if (!ativo || !Array.isArray(dados)) return;

                const opcoes = dados
                    .map((item: any) => {
                        const catId = item.id ?? item.idCategoria;
                        const nome = item.nome ?? item.titulo ?? item.descricao ?? item.nomeCategoria;
                        if (catId == null || !nome) return null;
                        return { value: String(catId), label: String(nome) };
                    })
                    .filter((item: OpcaoCategoria | null): item is OpcaoCategoria => item !== null);

                setCategorias(opcoes);
            } catch (e) {
                console.error("Erro ao carregar categorias:", e);
            }
        }

        carregarCategorias();
        return () => {
            ativo = false;
        };
    }, []);

    // ---------- Listagem ----------

    const fetchObras = useCallback(async () => {
        if (!id) return;
        setLoading(true);

        try {
            const params: SearchParams = {
                page: currentPage,
                pageSize,
                props: "titulo",
                orderBy,
                order,
                ...(searchTerm && { searchTerm }),
                filters: montarFiltros(
                    id,
                    situacao === "TODAS" ? undefined : situacao,
                    categoriaId,
                ),
            };

            const response = await apiGetObras(id, params);
            const dados = extrairDados<ObraPaginado["dados"]>(response);

            // Se a página ficou vazia (ex.: aprovou a última obra dela), volta uma página
            if (dados.content.length === 0 && dados.page > 1) {
                setCurrentPage(dados.page - 1);
                return;
            }

            setObras(dados.content);
            setCurrentPage(dados.page);
            setPageSize(dados.pageSize);
            setTotalPages(dados.totalPages);
            setTotalElements(dados.totalElements);
        } catch (e) {
            console.error("Erro ao carregar obras:", e);
            setErro("Não foi possível carregar as obras.");
        } finally {
            setLoading(false);
        }
    }, [id, currentPage, pageSize, orderBy, order, searchTerm, situacao, categoriaId]);

    useEffect(() => {
        fetchObras();
    }, [fetchObras]);

    // ---------- Resumo (uma única chamada: GET /summary) ----------

    const carregarResumo = useCallback(async () => {
        if (!id) return;

        try {
            const response = await apiGetResumoTriagem(id);
            setResumo(extrairDados<ResumoTriagem>(response));
        } catch (e) {
            console.error("Erro ao carregar resumo da triagem:", e);
        }
    }, [id]);

    useEffect(() => {
        carregarResumo();
    }, [carregarResumo]);

    const recarregar = useCallback(
        () => Promise.all([fetchObras(), carregarResumo()]),
        [fetchObras, carregarResumo],
    );

    const progresso = resumo.total
        ? Math.round(((resumo.aprovadas + resumo.desclassificadas) / resumo.total) * 100)
        : 0;

    const podeConcluir = resumo.total > 0 && resumo.pendentes === 0;

    // ---------- Handlers de filtro / paginação ----------

    const handlePageChange = (page: number) => setCurrentPage(page);

    const handlePageSizeChange = (event: ChangeEvent<HTMLSelectElement>) => {
        setPageSize(Number(event.target.value));
        setCurrentPage(1);
    };

    const handleSearchChange = (value: string) => {
        setSearchTerm(value);
        setCurrentPage(1);
    };

    const handleSituacaoChange = (value: SituacaoFiltro) => {
        setSituacao(value);
        setCurrentPage(1);
    };

    const handleCategoriaChange = (value: string) => {
        setCategoriaId(value);
        setCurrentPage(1);
    };

    const handleOrdenacaoChange = (value: OrdenacaoObraKey) => {
        setOrdenacao(value);
        setCurrentPage(1);
    };

    // ---------- Seleção ----------

    const estaSelecionada = (obraId: number) => selecionados.includes(obraId);

    const alternarSelecao = (obraId: number) =>
        setSelecionados((atuais) =>
            atuais.includes(obraId)
                ? atuais.filter((item) => item !== obraId)
                : [...atuais, obraId],
        );

    const todosDaPaginaSelecionados =
        obras.length > 0 && obras.every((obra) => selecionados.includes(obra.id));

    const alternarPagina = () => {
        const idsPagina = obras.map((obra) => obra.id);

        setSelecionados((atuais) =>
            todosDaPaginaSelecionados
                ? atuais.filter((item) => !idsPagina.includes(item))
                : [...new Set([...atuais, ...idsPagina])],
        );
    };

    const limparSelecao = () => setSelecionados([]);

    // ---------- Leitura e download ----------

    const visualizarObra = async (obra: ObraTriagem) => {
        setErro("");

        try {
            const response = await apiGetConteudoObra(obra.id);
            const conteudo = extrairDados<ConteudoObra>(response);
            setLeitura({ obra, texto: conteudo.texto });
        } catch (e) {
            console.error("Erro ao abrir obra:", e);
            setErro("Não foi possível abrir a obra.");
        }
    };

    const fecharLeitura = () => setLeitura(null);

    // Aprovar/desclassificar direto do modal de leitura
    const solicitarAcaoDaLeitura = (tipo: "APROVAR" | "DESCLASSIFICAR") => {
        if (!leitura) return;
        setAcaoPendente({ tipo, obra: leitura.obra });
        setLeitura(null);
    };


    const baixarObra = async (obra: ObraTriagem) => {
    setErro("");

    try {
        const response = await apiGetPdfObra(obra.id);
        baixarBlob(
            new Blob([response.data], { type: "application/pdf" }),
            `${nomeArquivo(obra.titulo)}.pdf`,
        );
    } catch (e) {
        console.error("Erro ao baixar obra:", e);
        setErro(`Não foi possível baixar a obra "${obra.titulo}".`);
    }
    };

    const baixarSelecionados = async () => {
        if (selecionados.length === 0 || baixando) return;

        if (selecionados.length > MAX_DOWNLOAD) {
            setErro(`Selecione no máximo ${MAX_DOWNLOAD} obras por vez.`);
            return;
        }

        setBaixando(true);
        setErro("");

        try {
            const response = await apiPostZipObras(selecionados);
            baixarBlob(
                new Blob([response.data], { type: "application/zip" }),
                `obras-${nomeArquivo(concurso?.titulo ?? "selecionadas")}.zip`,
            );
        } catch (e) {
            console.error("Erro ao baixar obras selecionadas:", e);
            setErro("Não foi possível baixar as obras selecionadas.");
        } finally {
            setBaixando(false);
        }
    };

    // ---------- Aprovar / desclassificar / concluir ----------

    const solicitarAcao = (tipo: AcaoPendente["tipo"], obra?: ObraTriagem) =>
        setAcaoPendente({ tipo, obra });

    const fecharAcao = () => {
        if (executando) return;
        setAcaoPendente(null);
    };

    const confirmarAcao = async (motivo?: string): Promise<boolean> => {
        if (!acaoPendente) return false;

        setExecutando(true);
        setErro("");

        try {
            if (acaoPendente.tipo === "CONCLUIR") {
                await apiConcluirTriagem(id);
                setAcaoPendente(null);
                navigate("/portal/concursos/listagem");
                return true;
            }

            const obra = acaoPendente.obra;
            if (!obra) return false;

            await apiPatchObraSituacao(
                obra.id,
                acaoPendente.tipo === "APROVAR" ? "APROVADA" : "DESCLASSIFICADA",
                motivo,
            );

            setSelecionados((atuais) => atuais.filter((item) => item !== obra.id));
            setAcaoPendente(null);
            await recarregar();
            return true;
        } catch (e: any) {
            console.error("Erro na triagem:", e?.response?.data ?? e);
            const mensagem = e?.response?.data?.message;

            setErro(
                Array.isArray(mensagem)
                    ? mensagem.join(" | ")
                    : mensagem ?? "Não foi possível concluir a ação. Tente novamente.",
            );
            return false;
        } finally {
            setExecutando(false);
        }
    };

    const opcoesCategoria = useMemo<OpcaoCategoria[]>(
        () => [{ value: "TODAS", label: "Todas" }, ...categorias],
        [categorias],
    );

    return {
        concurso,
        obras,
        loading,
        erro,
        setErro,

        currentPage,
        pageSize,
        totalPages,
        totalElements,
        handlePageChange,
        handlePageSizeChange,

        situacao,
        categoriaId,
        ordenacao,
        opcoesCategoria,
        handleSearchChange,
        handleSituacaoChange,
        handleCategoriaChange,
        handleOrdenacaoChange,

        resumo,
        progresso,
        podeConcluir,

        selecionados,
        estaSelecionada,
        alternarSelecao,
        todosDaPaginaSelecionados,
        alternarPagina,
        limparSelecao,

        visualizarObra,
        baixarObra,
        baixarSelecionados,
        baixando,
        leitura,
        fecharLeitura,
        solicitarAcaoDaLeitura,

        acaoPendente,
        executando,
        solicitarAcao,
        fecharAcao,
        confirmarAcao,

        autorSelecionado,
        setAutorSelecionado,

        voltar: () => navigate("/portal/concursos/listagem"),
    };
}