// views/Portal/Concursos/triagem.tsx

import React, { useEffect, useRef } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
    ArrowLeft,
    CalendarClock,
    Check,
    ClipboardCheck,
    ClipboardX,
    Clock,
    Download,
    Eye,
    FileText,
    User,
    X,
} from "lucide-react";
import Listagem, { type ListagemColumn } from "../../../components/search/listagem";
import SearchBar from "../../../components/search/searchBar";
import SelectFiltro from "../../../components/search/selectFiltro.tsx";

import ModalConfirmacao from "../../../components/modal/modalConfimacao";
import { formatarData } from "../../../utils/date";

import {
    OPCOES_ORDENACAO_OBRA,
    OPCOES_SITUACAO,
    ROTULO_SITUACAO,
    type ObraTriagem,
    type OrdenacaoObraKey,
    type SituacaoFiltro,
} from "../../../services/entities/obras/types/Obras.ts";
import "../../../assets/css/obras/Triagem.css";
import { useTriagem } from "../../../services/entities/obras/hook/usetriagem.ts";
import ContadorResultados from "../../../components/dashboard/contadorResultados.tsx";


const TriagemObras: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const location = useLocation();
    const navigate = useNavigate();

    const concursoId = id ?? (location.state?.concursoId != null ? String(location.state.concursoId) : undefined);

    const t = useTriagem(concursoId);

    useEffect(() => {
        if (!concursoId) navigate("/portal/concursos/listagem", { replace: true });
    }, [concursoId, navigate]);
   
    const selecionarTodosRef = useRef<HTMLInputElement>(null);

    const algumaSelecionadaNaPagina = t.obras.some(
        (obra) => t.estaSelecionada(obra.id)
    );

    useEffect(() => {
        if (selecionarTodosRef.current) {
            selecionarTodosRef.current.indeterminate =
                algumaSelecionadaNaPagina && !t.todosDaPaginaSelecionados;
        }
    }, [algumaSelecionadaNaPagina, t.todosDaPaginaSelecionados]);

    const columns: ListagemColumn<ObraTriagem>[] = [
        {
            key: "id",
            label: (
                <input
                    ref={selecionarTodosRef}
                    type="checkbox"
                    className="triagem-checkbox"
                    checked={t.todosDaPaginaSelecionados}
                    onChange={t.alternarPagina}
                    disabled={t.obras.length === 0}
                    aria-label="Selecionar todas as obras desta página"
                    title="Selecionar todas desta página"
                />
            ),
            width: "6%",
            align: "center",
            render: (obra) => (
                <input
                    type="checkbox"
                    className="triagem-checkbox"
                    checked={t.estaSelecionada(obra.id)}
                    onChange={() => t.alternarSelecao(obra.id)}
                    aria-label={`Selecionar a obra ${obra.titulo}`}
                />
            ),
        },
        {
            key: "autor",
            label: "Dados do Autor",
            width: "16%",
            render: (obra) => (
                <button
                    type="button"
                    className="triagem-autor-chip"
                    onClick={() => t.setAutorSelecionado(obra.autor ?? null)}
                    disabled={!obra.autor}
                    title="Ver dados do autor"
                >
                    <User size={18} aria-hidden="true" />
                    Autor
                </button>
            ),
        },
        {
            key: "titulo",
            label: "Título da Obra",
            width: "100%",
            render: (obra) => <span className="item-listagem">{obra.titulo}</span>,
        },
        {
            key: "categoria",
            label: "Categoria",
            width: "18%",
            render: (obra) => (
                <span className="triagem-categoria">{obra.categoria?.nome ?? "—"}</span>
            ),
        },
        {
            key: "situacao",
            label: "Situação",
            width: "18%",
            align: "center",
            render: (obra) => (
                <span className={`triagem-situacao triagem-situacao--${obra.situacao}`}>
                    {ROTULO_SITUACAO[obra.situacao]}
                </span>
            ),
        },
    ];

    // Textos do modal de confirmação conforme a ação
    const acao = t.acaoPendente;
    const textosModal = {
        APROVAR: {
            variante: "sucesso",
            titulo: "Aprovar obra",
            mensagem: `Deseja aprovar a obra "${acao?.obra?.titulo}"?`,
            descricao: "A obra seguirá para a próxima fase do concurso.",
            confirmar: "Aprovar",
        },
        DESCLASSIFICAR: {
            variante: "perigo",
            titulo: "Desclassificar obra",
            mensagem: `Deseja desclassificar a obra "${acao?.obra?.titulo}"?`,
            descricao: "A obra será removida da disputa.",
            confirmar: "Desclassificar",
        },
        CONCLUIR: {
            variante: "informacao",
            titulo: "Concluir triagem",
            mensagem: "Deseja concluir a triagem das obras?",
            descricao: "Depois de concluída, a triagem não poderá ser alterada.",
            confirmar: "Concluir",
        },
    } as const;

    const texto = acao ? textosModal[acao.tipo] : textosModal.APROVAR;

    const prazoFinalizacao = t.concurso?.dataFinalizacao
        ? formatarData(t.concurso.dataFinalizacao)
        : "Não definido";

    return (
        <div className="pagina-concursos__content triagem">

            {/* ---------- Cabeçalho do concurso + resumo ---------- */}
            <section className="triagem-resumo" aria-label="Resumo da triagem">
                <div className="triagem-concurso">

                    <div className="triagem-concurso__info">
                        <button type="button" className="triagem-voltar" onClick={t.voltar}>
                            <ArrowLeft size={16} aria-hidden="true" />
                            Voltar para a listagem
                        </button>

                        <h2 className="triagem-concurso__titulo">
                            {t.concurso?.titulo ?? "Carregando concurso..."}
                        </h2>

                        <p className="triagem-concurso__prazo">
                            <CalendarClock size={18} aria-hidden="true" />
                            Prazo de finalização: <strong>{prazoFinalizacao}</strong>
                        </p>
                    </div>
                </div>

                <ul className="triagem-indicadores">
                    <li className="triagem-indicador triagem-indicador--total">
                        <FileText size={26} aria-hidden="true" />
                        <div>
                            <strong>{t.resumo.total}</strong>
                            <span>Obras submetidas</span>
                        </div>
                    </li>
                    <li className="triagem-indicador triagem-indicador--desclassificadas">
                        <X size={26} aria-hidden="true" />
                        <div>
                            <strong>{t.resumo.desclassificadas}</strong>
                            <span>Desclassificadas</span>
                        </div>
                    </li>
                    <li className="triagem-indicador triagem-indicador--aprovadas">
                        <Check size={26} aria-hidden="true" />
                        <div>
                            <strong>{t.resumo.aprovadas}</strong>
                            <span>Aprovadas</span>
                        </div>
                    </li>
                    <li className="triagem-indicador triagem-indicador--pendentes">
                        <Clock size={26} aria-hidden="true" />
                        <div>
                            <strong>{t.resumo.pendentes}</strong>
                            <span>Pendentes</span>
                        </div>
                    </li>
                </ul>
            </section>

            <section className="concursos__content triagem-conteudo">

                {/* ---------- Filtros e ações ---------- */}
                <div className="triagem-filtros">
                    <div className="triagem-filtros__busca">
                        <SearchBar
                            label="Pesquisar por título"
                            placeholder="Digite o título da obra..."
                            onSearch={t.handleSearchChange}
                        />
                    </div>

                    <SelectFiltro<OrdenacaoObraKey>
                        label="Ordenar por"
                        value={t.ordenacao}
                        options={OPCOES_ORDENACAO_OBRA.map((o) => ({ value: o.key, label: o.label }))}
                        onChange={t.handleOrdenacaoChange}
                    />

                    <SelectFiltro<string>
                        label="Categoria"
                        value={t.categoriaId}
                        options={t.opcoesCategoria}
                        onChange={t.handleCategoriaChange}
                    />

                    <SelectFiltro<SituacaoFiltro>
                        label="Situação"
                        value={t.situacao}
                        options={OPCOES_SITUACAO}
                        onChange={t.handleSituacaoChange}
                    />

                    <div className="triagem-filtros__acoes">
                        <button
                            type="button"
                            className="triagem-botao triagem-botao--secundario"
                            onClick={t.baixarSelecionados}
                            disabled={t.selecionados.length === 0 || t.baixando}
                        >
                            <Download size={18} aria-hidden="true" />
                            {t.baixando
                                ? "Baixando..."
                                : `Baixar selecionados${t.selecionados.length ? ` (${t.selecionados.length})` : ""}`}
                        </button>

                        <button
                            type="button"
                            className="triagem-botao triagem-botao--primario"
                            onClick={() => t.solicitarAcao("CONCLUIR")}
                            disabled={!t.podeConcluir}
                            title={
                                t.podeConcluir
                                    ? "Concluir a triagem"
                                    : "Revise todas as obras pendentes para concluir"
                            }
                        >
                            <Check size={18} aria-hidden="true" />
                            Concluir triagem
                        </button>
                    </div>
                </div>

                {/* ---------- Progresso ---------- */}
                <div className="triagem-progresso">
                    <div
                        className="triagem-progresso__barra"
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={t.progresso}
                        aria-label="Progresso da triagem"
                    >
                        <div
                            className="triagem-progresso__preenchimento"
                            style={{ width: `${t.progresso}%` }}
                        />
                    </div>
                    <span className="triagem-progresso__texto">{t.progresso}% concluído</span>
                </div>

                {t.erro && (
                    <p className="triagem-erro" role="alert">
                        {t.erro}
                        <button type="button" onClick={() => t.setErro("")} aria-label="Fechar aviso">
                            <X size={16} />
                        </button>
                    </p>
                )}

              

                {/* ---------- Tabela ---------- */}
                <div className="triagem-tabela">
                    <Listagem
                        data={t.obras}
                        columns={columns}
                        loading={t.loading}

                        currentPage={t.currentPage}
                        totalPages={t.totalPages}
                        itemsPerPage={t.pageSize}

                        onPageChange={t.handlePageChange}
                        onItemsPerPageChange={t.handlePageSizeChange}

                        showEdit={() => false}
                        showDelete={() => false}

                        actions={[
                            {
                                key: "ver",
                                label: "Visualizar obra",
                                icon: <Eye size={19} />,
                                className: "listagem-action-ver",
                                onClick: t.visualizarObra,
                            },
                            {
                                key: "desclassificar",
                                label: "Desclassificar obra",
                                icon: <ClipboardX size={19} />,
                                className: "listagem-action-desclassificar",
                                onClick: (obra: ObraTriagem) => t.solicitarAcao("DESCLASSIFICAR", obra),
                                disabled: (obra: ObraTriagem) => obra.situacao === "DESCLASSIFICADA",
                            },
                            {
                                key: "aprovar",
                                label: "Aprovar obra",
                                icon: <ClipboardCheck size={19} />,
                                className: "listagem-action-aprovar",
                                onClick: (obra: ObraTriagem) => t.solicitarAcao("APROVAR", obra),
                                disabled: (obra: ObraTriagem) => obra.situacao === "APROVADA",
                            },
                            {
                                key: "baixar",
                                label: "Baixar obra",
                                icon: <Download size={19} />,
                                className: "listagem-action-baixar",
                                onClick: t.baixarObra,
                            },
                        ]}

                        emptyMessage="Nenhuma obra encontrada."
                    />
                </div>

                <div className="triagem-rodape">
                    <ContadorResultados
                        currentPage={t.currentPage}
                        pageSize={t.pageSize}
                        totalElements={t.totalElements}
                        singular="obra"
                        plural="obras"
                    />
                </div>
            </section>

            {/* ---------- Modal de confirmação ---------- */}
            <ModalConfirmacao
                isOpen={!!t.acaoPendente}
                variante={texto.variante}
                titulo={texto.titulo}
                mensagem={texto.mensagem}
                descricao={texto.descricao}
                textoConfirmar={texto.confirmar}
                textoCancelar="Cancelar"
                motivo={
                    acao?.tipo === "DESCLASSIFICAR"
                        ? {
                            label: "Motivo da desclassificação",
                            placeholder: "Explique por que a obra foi desclassificada...",
                            obrigatorio: true,
                            maxLength: 2000,
                        }
                        : undefined
                }
                onConfirm={t.confirmarAcao}
                onClose={t.fecharAcao}
            />

            {/* ---------- Modal de leitura da obra ---------- */}
            {t.leitura && (
                <div className="triagem-modal-overlay" onClick={t.fecharLeitura}>
                    <div
                        className="triagem-modal triagem-modal--leitura"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="titulo-modal-leitura"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h2 id="titulo-modal-leitura">
                            <FileText size={22} aria-hidden="true" />
                            {t.leitura.obra.titulo}
                        </h2>

                        <div className="triagem-leitura__texto" tabIndex={0}>
                            {t.leitura.texto || "Esta obra não possui texto."}
                        </div>

                        <div className="triagem-modal__acoes">
                            <button
                                type="button"
                                className="triagem-botao triagem-botao--secundario"
                                onClick={t.fecharLeitura}
                            >
                                Fechar
                            </button>

                            <button
                                type="button"
                                className="triagem-botao triagem-botao--perigo"
                                disabled={t.leitura.obra.situacao === "DESCLASSIFICADA"}
                                onClick={() => t.solicitarAcaoDaLeitura("DESCLASSIFICAR")}
                            >
                                <ClipboardX size={18} aria-hidden="true" />
                                Desclassificar
                            </button>

                            <button
                                type="button"
                                className="triagem-botao triagem-botao--sucesso"
                                disabled={t.leitura.obra.situacao === "APROVADA"}
                                onClick={() => t.solicitarAcaoDaLeitura("APROVAR")}
                            >
                                <ClipboardCheck size={18} aria-hidden="true" />
                                Aprovar
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ---------- Modal de dados do autor ---------- */}
            {t.autorSelecionado && (
                <div className="triagem-modal-overlay" onClick={() => t.setAutorSelecionado(null)}>
                    <div
                        className="triagem-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="titulo-modal-autor"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h2 id="titulo-modal-autor">
                            <User size={22} aria-hidden="true" />
                            Dados do autor
                        </h2>

                        <dl>
                            <dt>Nome</dt>
                            <dd>{t.autorSelecionado.nome}</dd>

                            <dt>Pseudônimo</dt>
                            <dd>{t.autorSelecionado.pseudonimo ?? "Não informado"}</dd>

                            <dt>E-mail</dt>
                            <dd>{t.autorSelecionado.email ?? "Não informado"}</dd>

                            <dt>Telefone</dt>
                            <dd>{t.autorSelecionado.telefone ?? "Não informado"}</dd>
                        </dl>

                        <button
                            type="button"
                            className="triagem-botao triagem-botao--primario"
                            onClick={() => t.setAutorSelecionado(null)}
                        >
                            Fechar
                        </button>
                    </div>
                </div>
            )}

        </div>
    );
};

export default TriagemObras;