import React, { useEffect, useId, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import "../../assets/css/components/searchBar.css";

interface SearchBarProps {
    /** Chamado com o texto (já sem espaços nas pontas) após o usuário parar de digitar */
    onSearch: (value: string) => void;
    /** Valor inicial do campo (o componente controla o texto internamente) */
    initialValue?: string;
    placeholder?: string;
    /** Tempo de espera após a última tecla, em ms */
    debounceMs?: number;
    ariaLabel?: string;
    /** Rótulo exibido acima do campo (opcional) */
    label?: string;
    className?: string;
}

const SearchBar: React.FC<SearchBarProps> = ({
    onSearch,
    initialValue = "",
    placeholder = "Pesquisar...",
    debounceMs = 400,
    ariaLabel = "Pesquisar",
    label,
    className = "",
}) => {
    const [text, setText] = useState(initialValue);
    const inputId = useId();

    // Último valor enviado ao pai, para não disparar busca repetida
    const ultimoEnviado = useRef(initialValue.trim());
    const onSearchRef = useRef(onSearch);
    onSearchRef.current = onSearch;

    const enviar = (valor: string) => {
        const limpo = valor.trim();
        if (limpo === ultimoEnviado.current) return;
        ultimoEnviado.current = limpo;
        onSearchRef.current(limpo);
    };

    useEffect(() => {
        const t = setTimeout(() => enviar(text), debounceMs);
        return () => clearTimeout(t);
    }, [text, debounceMs]);

    const limpar = () => {
        setText("");
        enviar("");
    };

    return (
        <div className={`search-field ${className}`.trim()}>
            {label && <label htmlFor={inputId} className="search-field__label">{label}</label>}

            <div className="search-bar">
            <Search size={17} className="search-bar__icone" aria-hidden="true" />

            <input
                id={inputId}
                type="text"
                className="search-bar__input"
                value={text}
                placeholder={placeholder}
                aria-label={label ? undefined : ariaLabel}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === "Enter") enviar(text);
                    if (e.key === "Escape" && text) limpar();
                }}
            />

            {text && (
                <button
                    type="button"
                    className="search-bar__limpar"
                    onClick={limpar}
                    aria-label="Limpar pesquisa"
                >
                    <X size={15} />
                </button>
            )}
            </div>
        </div>
    );
};

export default SearchBar;