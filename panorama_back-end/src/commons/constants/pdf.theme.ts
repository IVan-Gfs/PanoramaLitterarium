// Tema visual do PDF: para mudar cores, tamanhos, fontes ou logo, mexa só aqui.

export type ChaveFonte =
  | 'corpo'
  | 'corpoNegrito'
  | 'corpoItalico'
  | 'ui'
  | 'uiNegrito'
  | 'uiItalico';

export interface CoresSituacao {
  fundo: string;
  texto: string;
}

export const TEMA_PDF = {
  cores: {
    primaria: '#1d4ed8',
    primariaClara: '#eff4ff',
    primariaBorda: '#c7d7fe',
    texto: '#0f172a',
    suave: '#64748b',
    linha: '#e2e8f0',
    fundoCartao: '#f8fafc',
    aviso: { fundo: '#fffbeb', borda: '#fde68a', texto: '#92400e' },
    situacao: {
      PENDENTE: { fundo: '#ffedd5', texto: '#9a3412' },
      APROVADA: { fundo: '#dcfce7', texto: '#166534' },
      DESCLASSIFICADA: { fundo: '#fee2e2', texto: '#991b1b' },
    } as Record<string, CoresSituacao>,
  },

  pagina: {
    margemTopo: 100, // espaço do cabeçalho (logo + linha)
    margemBase: 72, // espaço do rodapé
    margemLateral: 64,
    alturaFaixa: 6, // faixa colorida no topo de cada página
  },

  tamanhos: {
    kicker: 9,
    titulo: 26, // título na ficha
    tituloTexto: 20, // título na página do texto
    rotulo: 8.5,
    valor: 11.5,
    corpo: 12.5,
    cabecalho: 9.5,
    rodape: 9.5,
  },

  logo: {
      largura: 180,
      altura: 43.2,
  },

  // Fontes: se o arquivo existir em assets/fonts (ou PDF_FONTS_PATH) ele é usado;
  // se não existir, cai na fonte padrão do PDF. Use arquivos .ttf ESTÁTICOS
  // (não variable fonts). Sugestão: Lora (corpo) e Inter (interface), do Google Fonts.
  fontes: {
    arquivos: {
      corpo: 'Lora-Regular.ttf',
      corpoNegrito: 'Lora-Bold.ttf',
      corpoItalico: 'Lora-Italic.ttf',
      ui: 'Inter-Regular.ttf',
      uiNegrito: 'Inter-Bold.ttf',
      uiItalico: 'Inter-Italic.ttf',
    } as Record<ChaveFonte, string>,
    padrao: {
      corpo: 'Times-Roman',
      corpoNegrito: 'Times-Bold',
      corpoItalico: 'Times-Italic',
      ui: 'Helvetica',
      uiNegrito: 'Helvetica-Bold',
      uiItalico: 'Helvetica-Oblique',
    } as Record<ChaveFonte, string>,
  },
};