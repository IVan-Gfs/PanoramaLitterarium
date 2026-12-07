
import React from "react";
import { Link, useLocation } from "react-router-dom";
import {
    ChevronRight,
    Home,
    Globe
} from "lucide-react";

import "../../assets/css/components/breadCrumbPortal.css";

interface ConfiguracaoPagina {
    titulo: string;
    descricao: string;
}

const nomesRotas: Record<string, string> = {
    "visao-geral": "Visão geral",
    concursos: "Concursos",
    publicar: "Publicar",
    editar: "Editar",
    listagem: "Listagem",
    triagem: "Triagem das obras",
    biblioteca: "Biblioteca",
    criterios: "Critérios Avaliativos",
    obras: "Obras",
    categorias: "Categorias",
    resultados: "Resultados",
    comunicacao: "Comunicação",
    perfil: "Perfil",
    configuracoes: "Configurações",
};

const configuracaoPaginas: Record<string, ConfiguracaoPagina> = {
    "/portal/visao-geral": {
        titulo: "Visão Geral",
        descricao: "Acompanhe as principais informações do portal.",
    },

    "/portal/concursos/listagem": {
        titulo: "Meus Concursos e Seleções",
        descricao: "Gerencie seus concursos, seleções e acompanhe suas publicações.",
    },

    "/portal/concursos/publicar": {
        titulo: "Publicar Concurso",
        descricao: "Cadastre e disponibilize novos concursos e seleções.",
    },

    "/portal/concursos/listagem/editar/:id": {
        titulo: "Editar Concurso",
        descricao: "Atualize as informações do concurso ou seleção.",
    },

    "/portal/concursos/listagem/triagem": {
        titulo: "Triagem de obras",
        descricao: "Analise e gerencie as obras inscritas no concurso.",
    },

    "/portal/biblioteca": {
        titulo: "Minha Biblioteca",
        descricao: "Gerencie o acervo literário da organização.",
    },

    "/portal/resultados": {
        titulo: "Resultados",
        descricao: "Acompanhe os resultados dos concursos e seleções.",
    },

    "/portal/comunicacao": {
        titulo: "Comunicação",
        descricao: "Gerencie as comunicações da organização.",
    },

    "/portal/perfil": {
        titulo: "Meu Perfil",
        descricao: "Visualize e atualize suas informações.",
    },

    "/portal/configuracoes": {
        titulo: "Configurações",
        descricao: "Gerencie as configurações do portal.",
    },
};

const BreadcrumbPortal: React.FC = () => {
    const location = useLocation();

    const caminhoAtual =
        location.pathname.replace(/\/+$/, "") || "/";

    // Identifica a página de edição independentemente do ID.
    const caminhoConfiguracao = caminhoAtual.replace(
        /^\/portal\/concursos\/listagem\/editar\/[^/]+$/,
        "/portal/concursos/listagem/editar/:id"
    );

    // Remove o ID da rota de edição e da triagem.
    const segmentos = caminhoAtual
        .split("/")
        .filter(Boolean)
        .filter((segmento) => segmento !== "portal");

    const segmentosVisiveis = segmentos.filter((segmento, index) => {
        // Remove o ID de edição.
        if (
            segmentos[index - 1] === "editar" &&
            /^\d+$/.test(segmento)
        ) {
            return false;
        }

        // Remove o ID de triagem, caso ainda exista em alguma rota antiga.
        if (
            segmentos[index - 1] === "triagem" &&
            /^\d+$/.test(segmento)
        ) {
            return false;
        }

        return true;
    });

    // Monta os caminhos usando os segmentos visíveis,
    // evitando que os índices fiquem incorretos.
    const breadcrumbs = segmentosVisiveis.map((segmento, index) => {
        const caminho =
            "/portal/" +
            segmentosVisiveis.slice(0, index + 1).join("/");

        return {
            nome: nomesRotas[segmento] || segmento,
            caminho,
            atual: index === segmentosVisiveis.length - 1,
        };
    });

    const pagina = configuracaoPaginas[caminhoConfiguracao];

    const titulo =
        pagina?.titulo ||
        breadcrumbs[breadcrumbs.length - 1]?.nome ||
        "Visão Geral";

    const descricao =
        pagina?.descricao ||
        "Panorama Litterarium";

    return (
        <div className="pl-breadcrumb">
            <div className="pl-breadcrumb__left">

                <div className="pl-breadcrumb__navigation">

                    <Link
                        to="/portal/visao-geral"
                        className="pl-breadcrumb__home"
                        title="Página inicial"
                    >
                        <Home size={17} />
                    </Link>

                    {breadcrumbs.map((item) => (
                        <React.Fragment key={item.caminho}>
                            <ChevronRight
                                size={16}
                                className="pl-breadcrumb__separator"
                            />

                            {item.atual || item.nome === "Concursos" ? (
                                <span className="pl-breadcrumb__current">
                                    {item.nome}
                                </span>
                            ) : (
                                <Link
                                    to={item.caminho}
                                    className="pl-breadcrumb__link"
                                >
                                    {item.nome}
                                </Link>
                            )}
                        </React.Fragment>
                    ))}

                </div>

                <div className="pl-breadcrumb__heading">

                    <span className="pl-breadcrumb__heading-title">
                        {titulo}
                    </span>

                    <span className="pl-breadcrumb__heading-description">
                        {descricao}
                    </span>

                </div>

            </div>

            <Link
                to="/"
                target="_blank"
                className="pl-breadcrumb__public-button"
            >
                <Globe size={18} />
                <span>Área Pública</span>
            </Link>
        </div>
    );
};

export default BreadcrumbPortal;
