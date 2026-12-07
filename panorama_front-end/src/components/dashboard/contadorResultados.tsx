// components/search/contadorResultados.tsx

import "../../assets/css/obras/contadorResultados.css";

interface ContadorResultadosProps {
    currentPage: number;
    pageSize: number;
    totalElements: number;
    singular?: string;
    plural?: string;
}

export default function ContadorResultados({
    currentPage,
    pageSize,
    totalElements,
    singular = "item",
    plural = "itens",
}: ContadorResultadosProps) {
    if (totalElements === 0) {
        // return <p className="contador-resultados">Nenhum resultado encontrado.</p>;
        return null;
    }

    const inicio = (currentPage - 1) * pageSize + 1;
    const fim = Math.min(currentPage * pageSize, totalElements);

    return (
        <p className="contador-resultados" aria-live="polite">
            Exibindo <strong>{inicio}</strong> a <strong>{fim}</strong> de{" "}
            <strong>{totalElements.toLocaleString("pt-BR")}</strong>{" "}
            {totalElements === 1 ? singular : plural}
        </p>
    );
}