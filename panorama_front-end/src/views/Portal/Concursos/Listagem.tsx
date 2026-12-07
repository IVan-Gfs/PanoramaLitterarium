import React from "react";
import { useConcurso } from "../../../services/entities/concurso/hook/useConcurso";
import type { ConcursoOrganizacao } from "../../../services/entities/concurso/type/Concurso";
import Listagem, {
    type ListagemColumn,
} from "../../../components/search/listagem";
import { formatarData } from "../../../utils/date";
import { useNavigate } from "react-router-dom";
import { Ban, ClipboardList, Pause, Play, Plus } from "lucide-react";
import ModalConfirmacao from "../../../components/modal/modalConfimacao";
import ModalCancelarConcurso from "../../../components/modal/modalCancelamento.tsx";
import SearchBar from "../../../components/search/searchBar";
import SelectFiltro from "../../../components/search/selectFiltro.tsx";
import {
    OPCOES_ORDENACAO,
    OPCOES_STATUS,
    type OrdenacaoKey,
    type StatusFiltro,
} from "../../../services/entities/concurso/type/Filtros.ts";
import "../../../assets/css/concurso/listagemPortal.css";
import "../../../assets/css/concurso/barraFiltrosConcurso.css";


const ListagemConcursoPortal: React.FC = () => {

    const {
        concursos,
        loading,
        currentPage,
        pageSize,
        totalPages,
        filters,
        handlePageChange,
        handlePageSizeChange,
        handleTogglePause,
        handleRequestDelete,
        handleCloseDeleteModal,
        handleConfirmDelete,
        concursoParaExcluir,
        handleRequestCancel,
        handleCloseCancelModal,
        handleConfirmCancel,
        concursoParaCancelar,
        cancelando,
        ordenacao,
        handleSearchChange,
        handleFilterChange,
        handleOrdenacaoChange,
    } = useConcurso();

    const navigate = useNavigate();

    // Leva para a tela de edição (reaproveita a tela de publicação)
    const handleEdit = (concurso: ConcursoOrganizacao) => {
        navigate(`/portal/concursos/listagem/editar/${concurso.id}`);
    };

    const handleTriagem = (concurso: ConcursoOrganizacao) => {
        navigate(`/portal/concursos/listagem/triagem/${concurso.id}`, {
            state: { concursoId: concurso.id, concurso },
        });
    };

    const columns: ListagemColumn<ConcursoOrganizacao>[] = [
        {
            key: "titulo",
            label: "Título",
            width: "100%",
            render: (concurso) => (
                <span className="item-listagem">
                    {concurso.titulo}
                </span>
            ),
        },
        {
            key: "prazoInscricao",
            label: "Prazo Inscrição",
            width: "20%",
            align: 'center',
            render: (concurso) => (
                <span className="item-listagem">
                    {formatarData(concurso.prazoInscricao)}
                </span>
            )
        },
        {
            key: "dataFinalizacao",
            label: "Prazo Finalização",
            width: "20%",
            align: 'center',
            render: (concurso) => (
                <span className="item-listagem">
                    {formatarData(concurso.dataFinalizacao)}
                </span>
            )
        },
        {
            key: "status",
            label: "Status",
            align: "center",
            width: "20%",
            render: (concurso) => (
                <span className={`item-listagem-status STATUS-` + concurso.status}>
                    {concurso.status}
                </span>
            )
        }
    ];

    return (
        <div className="pagina-concursos__content">

            <section className="concursos__content">

                <div className="filtros-concurso">

                    <SearchBar
                        label="Buscar por título"
                        placeholder="Busque por título do concurso..."
                        onSearch={handleSearchChange}
                    />

                    <SelectFiltro<StatusFiltro>
                        label="Status"
                        value={filters.status ?? "TODOS"}
                        options={OPCOES_STATUS}
                        onChange={(value) => handleFilterChange("status", value)}
                    />

                    <SelectFiltro<OrdenacaoKey>
                        label="Ordenar por"
                        value={ordenacao}
                        options={OPCOES_ORDENACAO.map((o: any) => ({ value: o.key, label: o.label }))}
                        onChange={handleOrdenacaoChange}
                    />

                    <button
                        type="button"
                        className="filtros-concurso__nova"
                        onClick={() => navigate("/portal/concursos/publicar")}
                    >
                        <span>Nova Seleção</span>
                        <Plus size={17} aria-hidden="true" />
                    </button>

                </div>

                <Listagem
                    data={concursos}
                    columns={columns}
                    loading={loading}

                    currentPage={currentPage}
                    totalPages={totalPages}
                    itemsPerPage={pageSize}

                    onPageChange={handlePageChange}
                    onItemsPerPageChange={handlePageSizeChange}

                    onRowClick={handleEdit}
                    onEdit={handleEdit}
                    onDelete={handleRequestDelete}
                    showEdit={(concurso) => concurso.status !== "CANCELADO"}
                    showDelete={(concurso) => concurso.status === "RASCUNHO"}

                    // Ações adicionais
                    actions={[
                        {
                            key: "triagem",
                            label: "Triagem das obras",
                            icon: <ClipboardList size={17} />,
                            className: "listagem-action-triagem",
                            onClick: handleTriagem,
                            disabled: (c) => !["PUBLICADO", "PAUSADO", "ENCERRADO"].includes(c.status),
                        },
                        {
                            key: "pausar",
                            label: "Pausar concurso",
                            icon: <Pause size={17} />,
                            className: "listagem-action-pause",
                            onClick: handleTogglePause,
                            visible: (c) => c.status === "PUBLICADO",
                        },
                        {
                            key: "reativar",
                            label: "Reativar concurso",
                            icon: <Play size={17} />,
                            className: "listagem-action-play",
                            onClick: handleTogglePause,
                            visible: (c) => c.status === "PAUSADO",
                        },
                        {
                            key: "cancelar",
                            label: "Cancelar concurso",
                            icon: <Ban size={17} />,
                            className: "listagem-action-cancel",
                            onClick: handleRequestCancel,
                            disabled: (c) => !["PUBLICADO", "PAUSADO",].includes(c.status),
                        },
                    ]}

                    emptyMessage="Nenhum concurso encontrado."
                />

            </section>

            <ModalConfirmacao
                isOpen={!!concursoParaExcluir}
                titulo="Confirmar exclusão"
                mensagem={
                    `Tem certeza que deseja excluir o concurso "${concursoParaExcluir?.titulo}"?`
                }
                descricao="Essa ação não poderá ser desfeita."
                textoConfirmar="Excluir"
                textoCancelar="Cancelar"
                onConfirm={handleConfirmDelete}
                onClose={handleCloseDeleteModal}
            />

            <ModalCancelarConcurso
                isOpen={!!concursoParaCancelar}
                tituloConcurso={concursoParaCancelar?.titulo}
                loading={cancelando}
                onConfirm={handleConfirmCancel}
                onClose={handleCloseCancelModal}
            />

        </div>
    );
};

export default ListagemConcursoPortal;