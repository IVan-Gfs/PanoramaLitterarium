import Select from "react-select";
import customSelectStyles, { type OptionType } from "../../assets/styles/select.Style";
import "../../assets/css/components/searchBar.css";

interface SelectFiltroProps<T extends string> {
    value: T;
    options: { value: T; label: string }[];
    onChange: (value: T) => void;
    label?: string;
    ariaLabel?: string;
    placeholder?: string;
    className?: string;
}


function SelectFiltro<T extends string>({
    value,
    options,
    onChange,
    label,
    ariaLabel,
    placeholder = "Selecione...",
    className = "",
}: SelectFiltroProps<T>) {
    const opcoes = options as OptionType[];
    const selecionada = opcoes.find((o) => o.value === value) ?? null;

    return (
        <div className={`select-filtro ${className}`.trim()}>
            {label && <label className="select-filtro__label">{label}</label>}

            <Select<OptionType>
                styles={customSelectStyles}
                classNamePrefix="react-select"
                options={opcoes}
                value={selecionada}
                onChange={(option) => {
                    if (option) onChange(option.value as T);
                }}
                isSearchable={false}
                placeholder={placeholder}
                aria-label={ariaLabel ?? label}
            />
        </div>
    );
}

export default SelectFiltro;