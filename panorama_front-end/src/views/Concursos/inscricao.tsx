import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { CircleX, FileCheck } from 'lucide-react';
import { apiGetConcursoById } from '../../services/entities/concurso/api/api.concurso';
import {
    apiGetMinhaInscricao,
    apiPostInscricao,
} from '../../services/entities/inscricao/api/api.inscricao';
import type { InscricaoResponse } from '../../services/entities/inscricao/type/Inscricao';
import type { Perfil } from '../../services/entities/usuario/type/Usuario';
import { useAuth } from '../../contexts/AuthContext';
import setaVoltar from '../../../public/imgs/arrow-back.png';
import '../../assets/css/inscricaoConcurso.css';

interface ObraForm {
    uid: string;
    categoriaId: number | null;
    titulo: string;
    texto: string;
}

interface CategoriaOpcao {
    id: number;
    nome: string;
}

interface ErrosInscricao {
    nome?: string;
    cpf?: string;
    telefone?: string;
    obra?: string;
    geral?: string;
}

function criarObraVazia(categoriaId: number | null = null): ObraForm {
    return {
        uid: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        categoriaId,
        titulo: "",
        texto: "",
    };
}

function apenasDigitos(valor: string): string {
    return valor.replace(/\D/g, "");
}

// (XX) XXXXX-XXXX ou (XX) XXXX-XXXX
function mascararTelefone(valor: string): string {
    const d = apenasDigitos(valor).slice(0, 11);
    if (d.length === 0) return "";
    if (d.length <= 2) return `(${d}`;
    if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

// 000.000.000-00
function mascararCpf(valor: string): string {
    const d = apenasDigitos(valor).slice(0, 11);
    if (d.length <= 3) return d;
    if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
    if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
    return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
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
    const [nome, setNome] = useState("");
    const [cpf, setCpf] = useState("");
    const [pseudonimo, setPseudonimo] = useState("");
    const email = user?.email ?? "";

    const [obras, setObras] = useState<ObraForm[]>([criarObraVazia()]);
    const [erros, setErros] = useState<ErrosInscricao>({});
    const [enviando, setEnviando] = useState(false);
    const [concluido, setConcluido] = useState(false);

    const perfil = user?.perfil as Perfil | undefined;

    useEffect(() => {
        const participante = perfil?.participante;

        setNome((prev) => prev || perfil?.nome || "");
        setCpf((prev) => (prev ? mascararCpf(prev) : mascararCpf(perfil?.cpf ?? "")));
        setTelefone((prev) => prev || mascararTelefone(perfil?.tel ?? ""));
        setPseudonimo((prev) => prev || participante?.pseudonimo || "");
    }, [
        perfil?.nome,
        perfil?.cpf,
        perfil?.tel,
        perfil?.participante?.pseudonimo,
    ]);

    // A autenticação é por cookie: se a sessão expirou a API responde 401 e o login salvo no navegador fica inválido
    const tratarSessaoExpirada = useCallback(
        async (error: any): Promise<boolean> => {
            if (error?.response?.status === 401) {
                await logout();
                navigate("/user/login", { state: { from: location }, replace: true });
                return true;
            }
            return false;
        },
        [logout, navigate, location]
    );

    useEffect(() => {
        if (user?.role !== "PARTICIPANTE") {
            setCarregando(false);
            return;
        }

        if (!Number.isFinite(id) || id <= 0) {
            setErroCarregar("Concurso não encontrado.");
            setCarregando(false);
            return;
        }

        let ativo = true;

        const carregar = async () => {
            setCarregando(true);
            setErroCarregar(null);

            try {
                const [respConcurso, respInscricao] = await Promise.all([
                    apiGetConcursoById(id),
                    apiGetMinhaInscricao(id),
                ]);

                if (!ativo) return;

                const dadosConcurso = respConcurso?.data?.dados ?? null;
                const rawInscricao = respInscricao?.data?.dados ?? null;

                const inscricaoAtual: InscricaoResponse | null =
                    rawInscricao && typeof rawInscricao === "object" && "inscricao" in rawInscricao
                        ? (rawInscricao.inscricao ?? null)
                        : rawInscricao;

                const participanteAtual =
                    rawInscricao && typeof rawInscricao === "object" && "participante" in rawInscricao
                        ? rawInscricao.participante
                        : inscricaoAtual?.participante;

                const perfilParticipante = (participanteAtual as any)?.perfil;

                setConcurso(dadosConcurso);
                setInscricao(inscricaoAtual);

                if (perfilParticipante?.nome || participanteAtual?.nome) {
                    setNome(perfilParticipante?.nome ?? participanteAtual?.nome ?? "");
                }
                if (perfilParticipante?.cpf || participanteAtual?.cpf) {
                    setCpf(mascararCpf(perfilParticipante?.cpf ?? participanteAtual?.cpf ?? ""));
                }
                if (participanteAtual?.pseudonimo) {
                    setPseudonimo(participanteAtual.pseudonimo);
                }

                if (inscricaoAtual?.telefoneContato) {
                    setTelefone(mascararTelefone(inscricaoAtual.telefoneContato));
                } else if (perfilParticipante?.tel) {
                    setTelefone(mascararTelefone(perfilParticipante.tel));
                }

                const cats: CategoriaOpcao[] = (dadosConcurso?.categorias ?? []).map((c: any) => ({
                    id: Number(c.id),
                    nome: c.nome,
                }));

                const enviadasIds = categoriasDaInscricao(inscricaoAtual);
                const categoriasLivres = cats.filter((c) => !enviadasIds.includes(c.id));

                if (cats.length === 1 && categoriasLivres.length === 1) {
                    setObras([criarObraVazia(categoriasLivres[0].id)]);
                } else if (categoriasLivres.length > 0) {
                    setObras((prev) =>
                        prev.map((obra, idx) =>
                            idx === 0 && (obra.categoriaId === null || enviadasIds.includes(obra.categoriaId))
                                ? { ...obra, categoriaId: categoriasLivres[0].id }
                                : obra
                        )
                    );
                }
            } catch (error: any) {
                if (!ativo) return;
                if (await tratarSessaoExpirada(error)) return;
                setErroCarregar("Não foi possível carregar o concurso.");
            } finally {
                if (ativo) setCarregando(false);
            }
        };

        carregar();

        return () => {
            ativo = false;
        };
    }, [id, user?.role, tratarSessaoExpirada]);

    const categorias: CategoriaOpcao[] = (concurso?.categorias ?? []).map((c: any) => ({
        id: Number(c.id),
        nome: c.nome,
    }));

    const categoriasEnviadas = categoriasDaInscricao(inscricao);
    const todasEnviadas =
        categorias.length > 0 && categorias.every((c) => categoriasEnviadas.includes(c.id));

    const taxa = Number(concurso?.taxaInscricao ?? 0);
    const concursoPago = taxa > 0;

    const prazoEncerrado =
        concurso?.prazoInscricao && new Date(concurso.prazoInscricao) < new Date();
    const inscricoesAbertas = concurso?.status === "PUBLICADO" && !prazoEncerrado;

    // Categoria já enviada anteriormente ou escolhida em outra obra desta tela
    const categoriaIndisponivel = (categoriaId: number, indiceAtual: number) =>
        categoriasEnviadas.includes(categoriaId) ||
        obras.some((o, i) => i !== indiceAtual && o.categoriaId === categoriaId);

    const categoriaEmUso = (categoriaId: number) =>
        categoriasEnviadas.includes(categoriaId) || obras.some((o) => o.categoriaId === categoriaId);

    const classeChip = (selecionada: boolean, indisponivel: boolean) =>
        `inscricaoChip ${selecionada ? "inscricaoChipSelecionado" : ""} ${
            indisponivel && !selecionada ? "inscricaoChipUsado" : ""
        }`;

    const atualizarTexto = (indice: number, texto: string) =>
        setObras((prev) => prev.map((o, i) => (i === indice ? { ...o, texto } : o)));

    const atualizarTitulo = (indice: number, titulo: string) =>
        setObras((prev) => prev.map((o, i) => (i === indice ? { ...o, titulo } : o)));

    const selecionarCategoria = (indice: number, categoriaId: number) =>
        setObras((prev) =>
            prev.map((o, i) => (i === indice ? { ...o, categoriaId } : o))
        );

    const adicionarObra = (categoriaId: number) =>
        setObras((prev) => [...prev, criarObraVazia(categoriaId)]);

    const removerObra = (indice: number) =>
        setObras((prev) => prev.filter((_, i) => i !== indice));

    const submeter = async () => {
        const novosErros: ErrosInscricao = {};

        const telefoneDigitos = apenasDigitos(telefone);
        const cpfDigitos = apenasDigitos(cpf);

        if (!nome.trim()) {
            novosErros.nome = "Informe seu nome completo.";
        }

        if (cpfDigitos.length !== 11) {
            novosErros.cpf = "Informe um CPF válido com 11 dígitos.";
        }

        if (telefoneDigitos.length < 10 || telefoneDigitos.length > 11) {
            novosErros.telefone = "Informe um telefone válido, com DDD.";
        }

        // Considera obras com qualquer conteúdo iniciado (título ou texto)
        const obrasIniciadas = obras.filter(
            (obra) => obra.titulo.trim() !== "" || obra.texto.trim() !== ""
        );

        if (obrasIniciadas.length === 0) {
            novosErros.obra = "Preencha o título e o texto de ao menos uma obra.";
        } else if (obrasIniciadas.some((obra) => obra.categoriaId === null)) {
            novosErros.obra = "Selecione a categoria da obra.";
        } else if (
            obrasIniciadas.some(
                (obra) => obra.titulo.trim() === "" || obra.texto.trim() === ""
            )
        ) {
            novosErros.obra = "Preencha tanto o título quanto o texto de cada obra enviada.";
        }

        setErros(novosErros);

        if (Object.keys(novosErros).length > 0) return;

        setEnviando(true);

        try {
            const payload = {
                nome: nome.trim(),
                cpf: cpfDigitos,
                telefoneContato: telefoneDigitos,
                pseudonimo: pseudonimo.trim(),
                obras: obrasIniciadas.map((obra) => ({
                    titulo: obra.titulo.trim(),
                    texto: obra.texto.trim(),
                    categoriaId: obra.categoriaId as number,
                })),
            };

            await apiPostInscricao(id, payload);
            setConcluido(true);
        } catch (error: any) {
            if (await tratarSessaoExpirada(error)) return;

            setErros({
                geral: extrairMensagem(error),
            });
        } finally {
            setEnviando(false);
        }
    };

    const botaoVoltar = (
        <button
            type="button"
            className="inscricaoVoltar"
            onClick={() => {
                if (location.key !== "default") {
                    navigate(-1);
                } else {
                    navigate("/portal/concursos");
                }
            }}
        >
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

    if (user?.role !== "PARTICIPANTE") {
        return renderAviso(
            "Inscrição indisponível",
            "Apenas contas de participante podem se inscrever em concursos."
        );
    }

    if (erroCarregar || !concurso) {
        return renderAviso(
            "Concurso não encontrado",
            erroCarregar ?? "Não foi possível carregar o concurso."
        );
    }

    if (concluido) {
        return (
            <div className="inscricaoPagina">
                <section className="inscricaoCard">
                    <h1 className="inscricaoTitulo">Inscrição realizada com sucesso!</h1>
                    <p className="inscricaoTextoAviso">
                        Suas obras foram submetidas ao concurso {concurso.titulo}.
                    </p>
                    {avisoPagamento}
                    <div className="inscricaoRodape">
                        <span />
                        <button
                            type="button"
                            className="inscricaoBtnSubmeter"
                            onClick={() => navigate("/concursos")}
                        >
                            Ver concursos
                        </button>
                    </div>
                </section>
            </div>
        );
    }

    if (concurso.linkInscricao) {
        return renderAviso(
            "Inscrição externa",
            "As inscrições deste concurso são feitas pelo link informado na página do concurso."
        );
    }

    if (!inscricoesAbertas) {
        return renderAviso(
            "Inscrições encerradas",
            "Este concurso não está recebendo inscrições."
        );
    }

    if (todasEnviadas) {

        const renderAviso = (titulo: string, texto: string) => (
            <div className="inscricaoPagina">
                {botaoVoltar}
                <section className="inscricaoCard inscricaoCardAviso">
                    <span><FileCheck size={40}/></span>
                    <h1 className="inscricaoTituloAviso">{titulo} </h1>
                    <p className="inscricaoTextoAviso">{texto}</p>
                </section>
            </div>
        );

        return renderAviso(
            "Obras já enviadas!",
            "Você já enviou uma obra em todas as categorias deste concurso."
        );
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
                <p className="inscricaoSubtitulo">Confira seus dados antes de continuar</p>

                <div className="inscricaoDados">
                    <label className="inscricaoCampo inscricaoCampoCheio">
                        <span className="inscricaoLabel">
                            <span className="inscricaoObrigatorio">*</span>
                            Nome completo:
                        </span>

                        <input
                            type="text"
                            className="inscricaoInput"
                            value={nome}
                            onChange={(e) => setNome(e.target.value)}
                            placeholder="Seu nome completo"
                        />
                        {erros.nome && <span className="inscricaoErro">{erros.nome}</span>}
                    </label>

                    <label className="inscricaoCampo inscricaoCampoMeio">
                        <span className="inscricaoLabel">
                            <span className="inscricaoObrigatorio">*</span>
                            CPF:
                        </span>

                        <input
                            type="text"
                            inputMode="numeric"
                            className="inscricaoInput"
                            value={cpf}
                            onChange={(e) => setCpf(mascararCpf(e.target.value))}
                            placeholder="000.000.000-00"
                        />
                        {erros.cpf && <span className="inscricaoErro">{erros.cpf}</span>}
                    </label>

                    <label className="inscricaoCampo inscricaoCampoMeio">
                        <span className="inscricaoLabel">
                            <span className="inscricaoObrigatorio">*</span>
                            Telefone:
                        </span>

                        <input
                            type="tel"
                            inputMode="tel"
                            className="inscricaoInput"
                            placeholder="(XX) XXXXX-XXXX"
                            value={telefone}
                            onChange={(e) => setTelefone(mascararTelefone(e.target.value))}
                        />

                        {erros.telefone && (
                            <span className="inscricaoErro">{erros.telefone}</span>
                        )}
                    </label>

                    <label className="inscricaoCampo inscricaoCampoCheio">
                        <span className="inscricaoLabel">E-mail:</span>

                        <input
                            type="email"
                            className="inscricaoInput"
                            value={email}
                            disabled
                        />
                    </label>

                    <label className="inscricaoCampo inscricaoCampoCheio">
                        <span className="inscricaoLabel">Pseudônimo:</span>

                        <input
                            type="text"
                            className="inscricaoInput"
                            value={pseudonimo}
                            onChange={(e) => setPseudonimo(e.target.value)}
                            placeholder="Seu pseudônimo literário"
                        />
                    </label>
                </div>

                {avisoPagamento}
            </section>

            <section className="inscricaoCard">
                <div className="inscricaoObraFixa">
                    <h2 className="inscricaoSecaoTitulo">Categoria:</h2>
                    <div className="inscricaoChips">
                        {categorias.map((cat) => {
                            const selecionada = obras[0]?.categoriaId === cat.id;
                            const indisponivel = categoriaIndisponivel(cat.id, 0);
                            return (
                                <button
                                    key={cat.id}
                                    type="button"
                                    className={classeChip(selecionada, indisponivel)}
                                    disabled={indisponivel}
                                    aria-pressed={selecionada}
                                    onClick={() => selecionarCategoria(0, cat.id)}
                                >
                                    {cat.nome}
                                </button>
                            );
                        })}
                    </div>

                    <input
                        type="text"
                        className="inscricaoInput inscricaoInputTituloObra"
                        placeholder="Título"
                        value={obras[0]?.titulo ?? ""}
                        onChange={(e) => atualizarTitulo(0, e.target.value)}
                    />
                    <p className="inscricaoFonteInfo">Fonte: Times New Roman | Tamanho: 14</p>
                    <textarea
                        className="campoObra"
                        value={obras[0]?.texto ?? ""}
                        placeholder="Digite ou cole o texto da obra"
                        onChange={(e) => atualizarTexto(0, e.target.value)}
                    />
                </div>

                {obras.slice(1).map((obra, i) => {
                    const indice = i + 1;
                    return (
                        <div key={obra.uid} className="inscricaoObraExtra">
                            <div className="inscricaoObraExtraTopo">
                                <div className="inscricaoChips">
                                    {categorias.map((cat) => {
                                        const selecionada = obras[indice]?.categoriaId === cat.id;
                                        const indisponivel = categoriaIndisponivel(cat.id, indice);
                                        return (
                                            <button
                                                key={cat.id}
                                                type="button"
                                                className={classeChip(selecionada, indisponivel)}
                                                disabled={indisponivel}
                                                aria-pressed={selecionada}
                                                onClick={() => selecionarCategoria(indice, cat.id)}
                                            >
                                                {cat.nome}
                                            </button>
                                        );
                                    })}
                                </div>
                                <button
                                    type="button"
                                    className="inscricaoRemover"
                                    onClick={() => removerObra(indice)}
                                >
                                    <CircleX />
                                </button>
                            </div>

                            <input
                                type="text"
                                className="inscricaoInput inscricaoInputTituloObra"
                                placeholder="Título"
                                value={obra.titulo}
                                onChange={(e) => atualizarTitulo(indice, e.target.value)}
                            />
                            <p className="inscricaoFonteInfo">Fonte: Times New Roman | Tamanho: 14</p>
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
                            Adicionar outra obra:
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

                {erros.obra && (
                    <div className="inscricaoErroBox" role="alert">
                        {erros.obra}
                    </div>
                )}
                {erros.geral && (
                    <div className="inscricaoErroBox" role="alert">
                        {erros.geral}
                    </div>
                )}

                <div className="inscricaoRodape">
                    <p className="inscricaoAtencao">
                        Somente obras com título e texto preenchidos serão enviadas.
                    </p>
                    <button
                        type="button"
                        className="inscricaoBtnSubmeter"
                        onClick={submeter}
                        disabled={enviando}
                    >
                        {enviando ? "Enviando..." : "Enviar inscrição"}
                    </button>
                </div>
            </section>
        </div>
    );
}