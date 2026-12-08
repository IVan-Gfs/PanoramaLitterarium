
import { useNavigate } from "react-router-dom";
import {
  BookOpen,
  CalendarDays,
  ChevronRight,
  ClipboardCheck,
  FileText,
  Library,
  Mail,
  Plus,
  Trophy,
  Users,
  Zap,
} from "lucide-react";

import "../../assets/css/visao-geral.css";
import { useVisaoGeral } from "../../services/entities/geral/useVisaoGeral";
import { STORAGE_CONFIG } from "../../services/constants/sistema.constants";

function formatDate(value?: string | null) {
  if (!value) return "Data não definida";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Data não definida";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function formatShortDate(value?: string | null) {
  if (!value) return { day: "--", monthYear: "Sem data" };

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return { day: "--", monthYear: "Sem data" };
  }

  return {
    day: new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      timeZone: "UTC",
    }).format(date),

    monthYear: new Intl.DateTimeFormat("pt-BR", {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(date).replace(".", ""),
  };
}

export default function VisaoGeral() {
  const navigate = useNavigate();

  const { data, loading, error, refetch } = useVisaoGeral();

  const indicadores = data?.indicadores;
  const concursos = data?.concursos ?? [];
  const proximosPrazos = data?.proximosPrazos ?? [];

  return (
    <div className="pl-content">

      {/* ERRO DE CARREGAMENTO */}
      {error && (
        <div className="pl-error" role="alert">
          <span>{error}</span>
          <button type="button" onClick={refetch}>
            Tentar novamente
          </button>
        </div>
      )}

       {/* AÇÕES RÁPIDAS */}
      <section className="pl-panel pl-quick-panel">

        <div className="pl-panel-heading">
          <h2>
            <Zap size={21} />
            Ações rápidas
          </h2>
        </div>

        <div className="pl-quick-actions">

          <button
            type="button"
            onClick={() => navigate("/portal/concursos/publicar")}
          >
            <Plus size={20} />
            <span>Publicar nova seleção</span>
            <ChevronRight size={17} />
          </button>

          <button
            type="button"
            onClick={() => navigate("/portal/concursos/listagem")}
          >
            <BookOpen size={20} />
            <span>Listar concursos</span>
            <ChevronRight size={17} />
          </button>

          <button
            type="button"
            onClick={() => navigate("/portal/comunicacao")}
          >
            <Mail size={20} />
            <span>Enviar comunicação</span>
            <ChevronRight size={17} />
          </button>

          <button
            type="button"
            onClick={() => navigate("/portal/talentos/autores")}
          >
            <Users size={20} />
            <span>Acessar o Banco de Talentos</span>
            <ChevronRight size={17} />
          </button>

        </div>

      </section>

      {/* INDICADORES */}
      <section className="pl-metrics" aria-label="Indicadores gerais">

        <article className="pl-metric-card">
          <div className="pl-metric-icon blue">
            <Trophy size={24} />
          </div>

          <div className="pl-metric-copy">
            <strong>Concursos ativos</strong>
            <span>Concursos em andamento no momento.</span>
          </div>

          <b>
            {loading ? "—" : indicadores?.concursosAtivos ?? 0}
          </b>
        </article>

        <article className="pl-metric-card">
          <div className="pl-metric-icon blue">
            <FileText size={24} />
          </div>

          <div className="pl-metric-copy">
            <strong>Obras recebidas</strong>
            <span>Total de obras inscritas.</span>
          </div>

          <b>
            {loading ? "—" : indicadores?.obrasRecebidas ?? 0}
          </b>
        </article>

        <article className="pl-metric-card">
          <div className="pl-metric-icon amber">
            <ClipboardCheck size={24} />
          </div>

          <div className="pl-metric-copy">
            <strong>Triagem</strong>
            <span>Obras aguardando triagem.</span>
          </div>

          <b>
            {loading ? "—" : indicadores?.triagemPendente ?? 0}
          </b>
        </article>

      </section>

      {/* CONCURSOS E PRÓXIMOS PRAZOS */}
      <section className="pl-dashboard-grid">

        {/* CONCURSOS */}
        <article className="pl-panel">

          <div className="pl-panel-heading">
            <h2>
              <BookOpen size={21} />
              Concursos em andamento
            </h2>

            <button
              type="button"
              className="pl-text-link"
              onClick={() => navigate("/portal/concursos/listagem")}
            >
              Ver todos
              <ChevronRight size={16} />
            </button>
          </div>

          {loading ? (
            <div className="pl-empty-state">
              Carregando concursos...
            </div>
          ) : concursos.length > 0 ? (

            <div className="pl-contest-list">

              {concursos.map((contest) => (
                <div className="pl-contest-row" key={contest.id}>

                  <div className="pl-contest-cover">
                    {contest.imgCapa ? (
                      <img
                        src={ `${STORAGE_CONFIG.BASE_URL}/${contest.imgCapa}` }
                        alt={`Capa de ${contest.titulo || "concurso"}`}
                      />
                    ) : (
                      <div className="pl-cover-placeholder">
                        <Library size={25} />
                      </div>
                    )}
                  </div>

                  <div className="pl-contest-info">

                    <strong>
                      {contest.titulo || "Concurso sem título"}
                    </strong>

                    <span
                      className={`pl-status status-${(contest.status || "").toLowerCase()}`}
                    >
                      <i />
                      <strong>
                        {contest.statusLabel.toUpperCase()}
                      </strong>
                    </span>

                    <small>
                      <CalendarDays size={15} />
                      Prazo de finalização: {formatDate(contest.dataFinalizacao)}
                    </small>

                  </div>

                  <button
                    type="button"
                    className="pl-outline-button"
                    onClick={() =>
                      navigate(`/portal/concursos/listagem/editar/${contest.id}`)
                    }
                  >
                    Gerenciar
                    <ChevronRight size={15} />
                  </button>

                </div>
              ))}

            </div>

          ) : (
            <div className="pl-empty-state">
              Você ainda não possui concursos publicados.
            </div>
          )}

        </article>

        {/* PRÓXIMOS PRAZOS */}
        <article className="pl-panel">

          <div className="pl-panel-heading">
            <h2>
              <CalendarDays size={21} />
              Próximos prazos
            </h2>
          </div>

          {loading ? (
            <div className="pl-empty-state">
              Carregando prazos...
            </div>
          ) : proximosPrazos.length > 0 ? (

            <div className="pl-deadline-list">

              {proximosPrazos.map((deadline) => {
                const date = formatShortDate(deadline.data);

                return (
                  <button
                    type="button"
                    className="pl-deadline-row"
                    key={`${deadline.concursoId}-${deadline.data}`}
                    onClick={() =>
                      navigate(
                        `/portal/concursos/listagem/editar/${deadline.concursoId}`
                      )
                    }
                  >

                    <span className="pl-date-tile">
                      <b>{date.day}</b>
                      <small>{date.monthYear}</small>
                    </span>

                    <span className="pl-deadline-title">
                      {deadline.titulo}
                    </span>

                  </button>
                );
              })}

            </div>

          ) : (
            <div className="pl-empty-state">
              Nenhum prazo de finalização próximo.
            </div>
          )}

        </article>

      </section>


    </div>
  );
}
