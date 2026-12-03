import type { Categoria } from "../../categoria/type/Categoria";

export interface Concurso {
    id: number;
    titulo: string;
    descricao: string;
    prazoInscricao: string;
    imgCapa: string;
    categorias: Categoria[]; 
}

export interface ConcursoOrganizacao {
    id: number;
    titulo: string;
    descricao: string;
    prazoInscricao: string;
    dataFinalizacao: string;
    status: string;
    motivoCancelamento: string | null;
    etapaAtual: number;
    imgCapa: string;
    pdfEdital: string;
    categorias: Categoria[]; 
}

export interface ConcursoCreate {
    titulo: string;
    imgCapa?: string;
    descricao?: string;
    qtdVencedores?: number;
    taxaInscricao?: number;
    tema?: string;
    municipio?: string;
    uf?: string;
    premiacao?: string;
    prazoInscricao?: string;
    limiteObras?: number;
    restricao?: string;
    etapaAtual?: number;
    limitesTexto?: string;
    linkInscricao?: string;
    linkEdital?: string;
    pdfEdital?: string;
    dataFinalizacao?: string;
    valorTotalPremios?: number;
    custoSelecionados?: number;
    grupoCriterio?: number;
    status?: string;
    categorias?: Number[];
}

export interface Organizacao {
  nomeFantasia: string;
}

export interface DetalhesConcurso {
  dados:{
    titulo: string;
    descricao:string;
    prazoInscricao: string;
    imgCapa: string;
    generoLiterario: string;
    categorias: Categoria[];
    organizacao: Organizacao[];
    linkEdital: string | null;
    linkInscricao: string | null;
    pdfEdital: string | null;
    dataFinalizacao: string | null;
    valorTotalPremios: number | null;
    custoSelecionados: number | null;
    restricao: string | null;
    limiteObras: number | null;
    grupoCriterio: GrupoCriterio[];
  }
}

export interface GrupoCriterio {
  nome: string;
  descricao: string;
}

export interface ConcursoPaginado {
  dados: {
    content: Concurso[];
    page: number;
    pageSize: number;
    totalPages: number;
    totalElements: number;
  }
}
export interface ConcursoOrganizacaoPaginado {
  dados: {
    content: ConcursoOrganizacao[];
    page: number;
    pageSize: number;
    totalPages: number;
    totalElements: number;
  }
}

export interface ErrosConcursos {
    titulo?: string[];
    imgCapa?: string[];
    generoLiterario?: string[];
    prazoInscricao?: string[];
    descricao?: string[];
    dataInicio?: string[];
    dataFim?: string[];
    organizacaoId?: string[];
}