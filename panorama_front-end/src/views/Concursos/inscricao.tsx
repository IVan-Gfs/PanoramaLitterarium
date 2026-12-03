import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { apiGetConcursoById } from '../../services/entities/concurso/api/api.concurso';
import {
    apiGetMinhaInscricao,
    apiPostInscricao,
    apiPostSubmissao,
} from '../../services/entities/inscricao/api/api.inscricao';
import type { InscricaoResponse } from '../../services/entities/inscricao/type/Inscricao';
import { useAuth } from '../../contexts/AuthContext';
import setaVoltar from '../../../public/imgs/arrow-back.png';
import '../../assets/css/inscricaoConcurso.css';

interface ObraForm {
    categoriaId: number | null;
    texto: string;
}

interface CategoriaOpcao {
    id: number;
    nome: string;
}

interface ErrosInscricao {
    telefone?: string;
    obra?: string;
    geral?: string;
}

const OBRA_VAZIA: ObraForm = { categoriaId: null, texto: "" };

function apenasDigitos(valor: string): string {
    return valor.replace(/\D/g, "");
}

// (XX) XXXXX-XXXX  ou  (XX) XXXX-XXXX
function mascararTelefone(valor: string): string {
    const d = apenasDigitos(valor).slice(0, 11);
    if (d.length === 0) return "";
    if (d.length <= 2) return `(${d}`;
    if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

function formatarMoeda(valor: number): string {
    return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function extrairMensagem(error: any): string {
    const msg = error?.response?.data?.message;
    if (Array.isArray(msg)) return msg.join(" ");
    return msg || "Não foi possível concluir a submissão. Tente novamente.";
}

function categoriasDaInscricao(inscricao: InscricaoResponse | null): number[] {
    return (inscricao?.submissao ?? [])
        .map((s) => Number(s.categoria?.id))
        .filter((n) => Number.isFinite(n) && n > 0);
}

export default function InscricaoConcurso() {

    const [searchParams] = useSearchParams();
    const id = Number(searchParams.get("id"));

    const navigate = useNavigate();
    const location = useLocation();
    const { user, logout } = useAuth();

    const [concurso, setConcurso] = useState<any>(null);
    const [inscricao, setInscricao] = useState<InscricaoResponse | null>(null);
    const [carregando, setCarregando] = useState(true);
    const [erroCarregar, setErroCarregar] = useState<string | null>(null);

    const [telefone, setTelefone] = useState("");
    const [obras, setObras] = useState<ObraForm[]>([{ ...OBRA_VAZIA }]);
    const [erros, setErros] = useState<ErrosInscricao>({});
    const [enviando, setEnviando] = useState(false);
    const [concluido, setConcluido] = useState(false);

    // Ajustar conforme o tipo Perfil: o pseudônimo fica em perfil.participante.pseudonimo (Prisma)
    const perfil = user?.perfil as any;
    const pseudonimo: string = perfil?.participante?.pseudonimo ?? perfil?.nome ?? "";

    // A autenticação é por cookie: se a sessão expirou a API responde 401 e o login salvo no navegador fica inválido
    const tratarSessaoExpirada = async (error: any): Promise<boolean> => {
        if (error?.response?.status === 401) {
            await logout();
            navigate("/user/login", { state: { from: location }, replace: true });
            return true;
        }
        return false;
    };

    useEffect(() => {
        if (user?.role !== 'PARTICIPANTE') {
            setCarregando(false);
            return;
        }

        if (!id) {
            setErroCarregar("Concurso não encontrado.");
            setCarregando(false);
            return;
        }

        const carregar = async () => {
            try {
                const [respConcurso, respInscricao] = await Promise.all([
                    apiGetConcursoById(id),
                    apiGetMinhaInscricao(id),
                ]);

                const dadosConcurso = respConcurso.data.dados;
                const minha: InscricaoResponse | null = respInscricao.data.dados ?? null;

                setConcurso(dadosConcurso);
                setInscricao(minha);

                if (minha?.telefoneContato) {
                    setTelefone(mascararTelefone(minha.telefoneContato));
                }

                // Com uma única categoria não há o que escolher: já vem selecionada
                const cats = dadosConcurso?.categorias ?? [];
                if (cats.length === 1 && !categoriasDaInscricao(minha).includes(Number(cats[0].id))) {
                    setObras([{ categoriaId: Number(cats[0].id), texto: "" }]);
                }
            } catch (error: any) {
                if (await tratarSessaoExpirada(error)) return;
                setErroCarregar("Não foi possível carregar o concurso.");
            } finally {
                setCarregando(false);
            }
        };

        carregar();
    }, [id, user?.role]);

    const categorias: CategoriaOpcao[] = (concurso?.categorias ?? []).map((c: any) => ({
        id: Number(c.id),
        nome: c.nome,
    }));

    const categoriasEnviadas = categoriasDaInscricao(inscricao);
    const todasEnviadas = categorias.length > 0 && categorias.every((c) => categoriasEnviadas.includes(c.id));

    const taxa = Number(concurso?.taxaInscricao ?? 0);
    const concursoPago = taxa > 0;

    const prazoEncerrado = concurso?.prazoInscricao && new Date(concurso.prazoInscricao) < new Date();
    const inscricoesAbertas = concurso?.status === 'PUBLICADO' && !prazoEncerrado;

    const telefoneTravado = !!inscricao && inscricao.status !== 'CANCELADA' && !!inscricao.telefoneContato;

    // Categoria já enviada anteriormente ou escolhida em outra obra desta tela
    const categoriaIndisponivel = (categoriaId: number, indiceAtual: number) =>
        categoriasEnviadas.includes(categoriaId) ||
        obras.some((o, i) => i !== indiceAtual && o.categoriaId === categoriaId);

    const categoriaEmUso = (categoriaId: number) =>
        categoriasEnviadas.includes(categoriaId) || obras.some((o) => o.categoriaId === categoriaId);

    const classeChip = (selecionada: boolean, indisponivel: boolean) =>
        `inscricaoChip ${selecionada ? "inscricaoChipSelecionado" : ""} ${indisponivel && !selecionada ? "inscricaoChipUsado" : ""}`;

    const atualizarTexto = (indice: number, texto: string) =>
        setObras((prev) => prev.map((o, i) => (i === indice ? { ...o, texto } : o)));

    const selecionarCategoriaPrincipal = (categoriaId: number) =>
        setObras((prev) => prev.map((o, i) => (i === 0 ? { ...o, categoriaId } : o)));

    const adicionarObra = (categoriaId: number) =>
        setObras((prev) => [...prev, { categoriaId, texto: "" }]);

    const removerObra = (indice: number) =>
        setObras((prev) => prev.filter((_, i) => i !== indice));

    // Após uma falha parcial, recarrega a inscrição e tira da tela as obras que já foram gravadas
    const sincronizarInscricao = async () => {
        try {
            const resp = await apiGetMinhaInscricao(id);
            const minha: InscricaoResponse | null = resp.data.dados ?? null;
            const enviadas = categoriasDaInscricao(minha);

            setInscricao(minha);
            setObras((prev) => {
                const restantes = prev.filter((o) => o.categoriaId === null || !enviadas.includes(o.categoriaId));
                return restantes.length > 0 ? restantes : [{ ...OBRA_VAZIA }];
            });
        } catch {
            // mantém o estado atual
        }
    };

    const submeter = async () => {
        const novosErros: ErrosInscricao = {};

        const telefoneDigitos = apenasDigitos(telefone);
        if (telefoneDigitos.length < 10) {
            novosErros.telefone = "Informe um telefone válido, com DDD.";
        }

        // Somente obras com texto são submetidas
        const obrasPreenchidas = obras.filter((o) => o.texto.trim() !== "");
        if (obrasPreenchidas.length === 0) {
            novosErros.obra = "Preencha o texto de ao menos uma obra para submeter.";
        } else if (obrasPreenchidas.some((o) => o.categoriaId === null)) {
            novosErros.obra = "Selecione a categoria da obra.";
        }

        setErros(novosErros);
        if (Object.keys(novosErros).length > 0) return;

        setEnviando(true);
        try {
            let inscricaoId = inscricao?.id;

            if (!inscricaoId || inscricao?.status === 'CANCELADA') {
                const resp = await apiPostInscricao(id, telefoneDigitos);
                inscricaoId = resp.data.dados.id;
            }

            for (const obra of obrasPreenchidas) {
                await apiPostSubmissao(inscricaoId as string, {
                    texto: obra.texto.trim(),
                    categoriaId: obra.categoriaId as number,
                });
            }

            setConcluido(true);
        } catch (error: any) {
            if (await tratarSessaoExpirada(error)) return;
            await sincronizarInscricao();
            setErros({ geral: extrairMensagem(error) });
        } finally {
            setEnviando(false);
        }
    };

    const botaoVoltar = (
        <button type="button" className="inscricaoVoltar" onClick={() => {
            if (location.key !== "default") {navigate(-1);
            } else {
                navigate("/portal/concursos");
            }
        }}>
            <img src={setaVoltar} alt="" className="inscricaoIconeVoltar" />
            <span>Voltar para concursos</span>
        </button>
    );

    // TODO (provisório): trocar pelo módulo de pagamento quando existir
    const avisoPagamento = concursoPago && (
        <div className="inscricaoAvisoPagamento" role="note">
            Este concurso possui taxa de inscrição de {formatarMoeda(taxa)}. Após a submissão, será necessário
            enviar o comprovante de pagamento posteriormente.
        </div>
    );

    const renderAviso = (titulo: string, texto: string) => (
        <div className="inscricaoPagina">
            {botaoVoltar}
            <section className="inscricaoCard">
                <h1 className="inscricaoTitulo">{titulo}</h1>
                <p className="inscricaoTextoAviso">{texto}</p>
            </section>
        </div>
    );

    if (carregando) return renderAviso("Carregando...", "");

    if (user?.role !== 'PARTICIPANTE') {
        return renderAviso("Inscrição indisponível", "Apenas contas de participante podem se inscrever em concursos.");
    }

    if (erroCarregar || !concurso) {
        return renderAviso("Concurso não encontrado", erroCarregar ?? "Não foi possível carregar o concurso.");
    }

    if (concluido) {
        return (
            <div className="inscricaoPagina">
                <section className="inscricaoCard">
                    <h1 className="inscricaoTitulo">Inscrição realizada com sucesso!</h1>
                    <p className="inscricaoTextoAviso">Suas obras foram submetidas ao concurso {concurso.titulo}.</p>
                    {avisoPagamento}
                    <div className="inscricaoRodape">
                        <span />
                        <button type="button" className="inscricaoBtnSubmeter" onClick={() => navigate("/concursos")}>
                            Ver concursos
                        </button>
                    </div>
                </section>
            </div>
        );
    }

    if (concurso.linkInscricao) {
        return renderAviso("Inscrição externa", "As inscrições deste concurso são feitas pelo link informado na página do concurso.");
    }

    if (!inscricoesAbertas) {
        return renderAviso("Inscrições encerradas", "Este concurso não está recebendo inscrições.");
    }

    if (todasEnviadas) {
        return renderAviso("Obras já enviadas", "Você já enviou uma obra em todas as categorias deste concurso.");
    }

    return (
        <div className="inscricaoPagina">

            {botaoVoltar}

            <section className="inscricaoCard">
                <div className="inscricaoCabecalho">
                    <h1 className="inscricaoTitulo">{concurso.titulo}</h1>
                    <span className="inscricaoOrganizador">
                        Organizador: <strong>{concurso.organizacao?.nomeFantasia}</strong>
                    </span>
                </div>
                <p className="inscricaoSubtitulo">Confirme seus dados antes da submissão ao concurso</p>

                <div className="inscricaoDados">
                    <label className="inscricaoCampo inscricaoCampoPseudonimo">
                        <span className="inscricaoLabel">Pseudônimo:</span>
                        <input className="inscricaoInput" value={pseudonimo} readOnly />
                    </label>

                    <label className="inscricaoCampo inscricaoCampoTelefone">
                        <span className="inscricaoLabel">
                            <span className="inscricaoObrigatorio">*</span>Número de telefone para contato:
                        </span>
                        <input
                            type="tel"
                            inputMode="tel"
                            className="inscricaoInput"
                            placeholder="(XX) XXXXX-XXXX"
                            value={telefone}
                            disabled={telefoneTravado}
                            onChange={(e) => setTelefone(mascararTelefone(e.target.value))}
                        />
                        {erros.telefone && <span className="inscricaoErro">{erros.telefone}</span>}
                    </label>
                </div>

                {avisoPagamento}
            </section>

            <section className="inscricaoCard">

                <h2 className="inscricaoSecaoTitulo">Selecione a categoria para a obra</h2>
                <div className="inscricaoChips">
                    {categorias.map((cat) => {
                        const selecionada = obras[0].categoriaId === cat.id;
                        const indisponivel = categoriaIndisponivel(cat.id, 0);
                        return (
                            <button
                                key={cat.id}
                                type="button"
                                className={classeChip(selecionada, indisponivel)}
                                disabled={indisponivel}
                                aria-pressed={selecionada}
                                onClick={() => selecionarCategoriaPrincipal(cat.id)}
                            >
                                {cat.nome}
                            </button>
                        );
                    })}
                </div>

                <p className="inscricaoFonteInfo">Fonte: Times New Roman | Tamanho: 14</p>
                <textarea
                    className="campoObra"
                    value={obras[0].texto}
                    placeholder="Digite ou cole o texto da sua obra"
                    onChange={(e) => atualizarTexto(0, e.target.value)}
                />

                {obras.slice(1).map((obra, i) => {
                    const indice = i + 1;
                    const cat = categorias.find((c) => c.id === obra.categoriaId);
                    return (
                        <div key={obra.categoriaId} className="inscricaoObraExtra">
                            <div className="inscricaoObraExtraTopo">
                                <h3 className="inscricaoObraExtraTitulo">Obra em {cat?.nome}</h3>
                                <button type="button" className="inscricaoRemover" onClick={() => removerObra(indice)}>
                                    Remover
                                </button>
                            </div>
                            <textarea
                                className="campoObra"
                                value={obra.texto}
                                placeholder="Digite ou cole o texto da sua obra"
                                onChange={(e) => atualizarTexto(indice, e.target.value)}
                            />
                        </div>
                    );
                })}

                {categorias.length > 1 && (
                    <>
                        <h2 className="inscricaoSecaoTitulo inscricaoSecaoMais">
                            Caso deseje submeter mais uma obra, selecione a categoria
                        </h2>
                        <div className="inscricaoChips">
                            {categorias.map((cat) => {
                                const emUso = categoriaEmUso(cat.id);
                                return (
                                    <button
                                        key={cat.id}
                                        type="button"
                                        className={classeChip(false, emUso)}
                                        disabled={emUso}
                                        onClick={() => adicionarObra(cat.id)}
                                    >
                                        {cat.nome}
                                    </button>
                                );
                            })}
                        </div>
                    </>
                )}

                {erros.obra && <div className="inscricaoErroBox" role="alert">{erros.obra}</div>}
                {erros.geral && <div className="inscricaoErroBox" role="alert">{erros.geral}</div>}

                <div className="inscricaoRodape">
                    <p className="inscricaoAtencao">Atenção! Somente campos de obra preenchidos serão submetidos.</p>
                    <button type="button" className="inscricaoBtnSubmeter" onClick={submeter} disabled={enviando}>
                        {enviando ? "Enviando..." : "Submeter"}
                    </button>
                </div>

            </section>
        </div>
    );
}
