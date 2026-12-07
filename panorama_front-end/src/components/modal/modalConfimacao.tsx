import React, { useEffect, useState, type ReactNode } from "react";
import { AlertTriangle, CircleCheck, Info, X } from "lucide-react";
import "../../assets/css/components/modalConfimacao.css";

export type VarianteModal = "perigo" | "sucesso" | "informacao";

export interface CampoMotivo {
    label?: string;
    placeholder?: string;
    obrigatorio?: boolean;
    maxLength?: number;
}

interface ModalConfirmacaoProps {
    isOpen: boolean;
    titulo?: string;
    mensagem: string;
    descricao?: string;
    textoConfirmar?: string;
    textoCancelar?: string;

    // "perigo" (padrão): alerta vermelho. "sucesso": verde. "informacao": azul.
    variante?: VarianteModal;
    // Substitui o ícone padrão da variante
    icone?: ReactNode;
    // Quando informado, exibe um campo de texto e envia o valor ao onConfirm
    motivo?: CampoMotivo;

    onConfirm: (motivo?: string) => Promise<boolean | void> | boolean | void;
    onClose: () => void;
}

const ICONES_PADRAO: Record<VarianteModal, ReactNode> = {
    perigo: <AlertTriangle size={27} />,
    sucesso: <CircleCheck size={27} />,
    informacao: <Info size={27} />,
};

const ModalConfirmacao: React.FC<ModalConfirmacaoProps> = ({
    isOpen,
    titulo = "Confirmar exclusão",
    mensagem,
    descricao = "Essa ação não poderá ser desfeita.",
    textoConfirmar = "Excluir",
    textoCancelar = "Cancelar",
    variante = "perigo",
    icone,
    motivo,
    onConfirm,
    onClose,
}) => {
    const [loading, setLoading] = useState(false);
    const [erro, setErro] = useState(false);
    const [motivoTexto, setMotivoTexto] = useState("");
    const [erroMotivo, setErroMotivo] = useState(false);

    // Limpa o estado toda vez que o modal abre
    useEffect(() => {
        if (!isOpen) return;
        setMotivoTexto("");
        setErroMotivo(false);
        setErro(false);
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape" && !loading) {
                onClose();
            }
        };

        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [isOpen, loading, onClose]);

    if (!isOpen) return null;

    const limiteMotivo = motivo?.maxLength ?? 2000;

    const handleConfirm = async () => {
        const textoMotivo = motivoTexto.trim();

        if (motivo?.obrigatorio && !textoMotivo) {
            setErroMotivo(true);
            return;
        }

        setLoading(true);
        setErro(false);

        try {
            const sucesso = await onConfirm(
                motivo ? textoMotivo || undefined : undefined,
            );

            if (sucesso === false) {
                setErro(true);
                return;
            }

            onClose();
        } catch {
            setErro(true);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div
            className="modal-confirmacao__overlay"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !loading) {
                    onClose();
                }
            }}
        >
            <div
                className={`modal-confirmacao modal-confirmacao--${variante}`}
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="modal-confirmacao-titulo"
                aria-describedby="modal-confirmacao-mensagem"
            >
                <button
                    type="button"
                    className="modal-confirmacao__fechar"
                    onClick={onClose}
                    disabled={loading}
                    aria-label="Fechar modal"
                >
                    <X size={20} />
                </button>

                <div className="modal-confirmacao__icone">
                    {icone ?? ICONES_PADRAO[variante]}
                </div>

                <h2 id="modal-confirmacao-titulo">
                    {titulo}
                </h2>

                <p
                    id="modal-confirmacao-mensagem"
                    className="modal-confirmacao__mensagem"
                >
                    {mensagem}
                </p>

                {descricao && (
                    <p className="modal-confirmacao__descricao">
                        {descricao}
                    </p>
                )}

                {motivo && (
                    <div className="modal-confirmacao__campo">
                        <label htmlFor="modal-confirmacao-motivo">
                            {motivo.label ?? "Motivo"}
                            {motivo.obrigatorio && (
                                <span className="modal-confirmacao__obrigatorio"> *</span>
                            )}
                        </label>

                        <textarea
                            id="modal-confirmacao-motivo"
                            value={motivoTexto}
                            onChange={(event) => {
                                setMotivoTexto(event.currentTarget.value);
                                setErroMotivo(false);
                            }}
                            placeholder={motivo.placeholder}
                            maxLength={limiteMotivo}
                            rows={4}
                            disabled={loading}
                            autoFocus
                            aria-invalid={erroMotivo}
                            aria-describedby={erroMotivo ? "modal-confirmacao-motivo-erro" : undefined}
                        />

                        <div className="modal-confirmacao__campo-rodape">
                            {erroMotivo ? (
                                <span
                                    id="modal-confirmacao-motivo-erro"
                                    className="modal-confirmacao__erro-campo"
                                    role="alert"
                                >
                                    Informe o motivo para continuar.
                                </span>
                            ) : (
                                <span />
                            )}

                            <span className="modal-confirmacao__contador">
                                {motivoTexto.length}/{limiteMotivo}
                            </span>
                        </div>
                    </div>
                )}

                {erro && (
                    <p className="modal-confirmacao__erro" role="alert">
                        Não foi possível concluir a operação. Tente novamente.
                    </p>
                )}

                <div className="modal-confirmacao__acoes">
                    <button
                        type="button"
                        className="modal-confirmacao__btn modal-confirmacao__btn--cancelar"
                        onClick={onClose}
                        disabled={loading}
                    >
                        {textoCancelar}
                    </button>

                    <button
                        type="button"
                        className="modal-confirmacao__btn modal-confirmacao__btn--confirmar"
                        onClick={handleConfirm}
                        disabled={loading}
                    >
                        {loading ? "Aguarde..." : textoConfirmar}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ModalConfirmacao;