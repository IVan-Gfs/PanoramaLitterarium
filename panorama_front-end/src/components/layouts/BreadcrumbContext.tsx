import { createContext, useContext, useState, type ReactNode } from "react";

interface BreadcrumbCtx {
    rotulo?: string;
    setRotulo: (rotulo?: string) => void;
}

const Ctx = createContext<BreadcrumbCtx>({ setRotulo: () => { } });

export function BreadcrumbProvider({ children }: { children: ReactNode }) {
    const [rotulo, setRotulo] = useState<string>();

    return (
        <Ctx.Provider value={{ rotulo, setRotulo }}>
            {children}
        </Ctx.Provider>
    );
}

export const useBreadcrumb = () => useContext(Ctx);