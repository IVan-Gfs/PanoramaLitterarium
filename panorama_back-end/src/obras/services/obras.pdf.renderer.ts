import PDFDocument = require('pdfkit');
import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';
import { TEMA_PDF as T, type ChaveFonte } from '../../commons/constants/pdf.theme';

export interface DadosPdfObra {
  titulo: string;
  texto: string;
  categoria: string;
  situacao: string; // rótulo: "Pendente", "Aprovada"...
  motivoDesclassificacao?: string;
  triadoEm?: string; // data/hora da triagem, se houver
  situacaoChave: string; // PENDENTE | APROVADA | DESCLASSIFICADA
  concurso: string;
  geradoEm: string;
  autorVisivel: boolean;
  autor?: {
    nome: string;
    pseudonimo?: string | null;
    email: string;
    telefone?: string | null;
  };
}

type Fontes = Record<ChaveFonte, string>;

interface Linha {
  rotulo: string;
  valor?: string;
  situacao?: { texto: string; chave: string };
}

// Logo: PNG ou JPG (o PDFKit não lê SVG).
// Padrão: <raiz>/assets/logo-panorama.png ou o caminho em PDF_LOGO_PATH.
// Sem o arquivo, o PDF usa o nome em texto no lugar do logo.
let logoEmCache: Buffer | null | undefined;

function carregarLogo(): Buffer | null {
  if (logoEmCache !== undefined) return logoEmCache;

  const caminhoConfigurado = process.env.PDF_LOGO_PATH;

  const caminho = caminhoConfigurado
    ? resolve(process.cwd(), caminhoConfigurado)
    : resolve(process.cwd(), 'assets', 'logo-panorama.png');

  console.log('[PDF] Diretório atual:', process.cwd());
  console.log('[PDF] Caminho da logo:', caminho);
  console.log('[PDF] Logo encontrada:', existsSync(caminho));

  if (!existsSync(caminho)) {
    console.warn('[PDF] Logo não encontrada. Utilizando nome textual.');
    logoEmCache = null;
    return null;
  }

  logoEmCache = readFileSync(caminho);

  console.log('[PDF] Logo carregada com sucesso!');

  return logoEmCache;
}

function registrarFontes(doc: PDFKit.PDFDocument): Fontes {
  const pasta = process.env.PDF_FONTS_PATH ?? resolve(process.cwd(), 'assets', 'fonts');
  const resultado = {} as Fontes;

  (Object.keys(T.fontes.padrao) as ChaveFonte[]).forEach((chave) => {
    const caminho = resolve(pasta, T.fontes.arquivos[chave]);

    if (existsSync(caminho)) {
      doc.registerFont(`tema-${chave}`, caminho);
      resultado[chave] = `tema-${chave}`;
    } else {
      resultado[chave] = T.fontes.padrao[chave];
    }
  });

  return resultado;
}

function limparTexto(texto: string): string {
  return texto.replace(/\r\n?/g, '\n').replace(/\u0000/g, '');
}

// A fonte já precisa estar definida em `doc` antes de chamar
function truncar(doc: PDFKit.PDFDocument, texto: string, largura: number): string {
  if (doc.widthOfString(texto) <= largura) return texto;

  let corte = texto;
  while (corte.length > 1 && doc.widthOfString(corte + '…') > largura) {
    corte = corte.slice(0, -1);
  }
  return corte.trimEnd() + '…';
}

export function renderizarPdf(dados: DadosPdfObra): Promise<Buffer> {
  return new Promise((resolver, rejeitar) => {
    const L = T.pagina.margemLateral;

    const doc = new PDFDocument({
      size: 'A4',
      margins: {
        top: T.pagina.margemTopo,
        bottom: T.pagina.margemBase,
        left: L,
        right: L,
      },
      bufferPages: true, // necessário para numerar as páginas no final
      info: {
        Title: dados.titulo,
        Author: 'Panorama Litterarium',
        Creator: 'Panorama Litterarium',
      },
    });

    const partes: Buffer[] = [];
    doc.on('data', (parte: Buffer) => partes.push(parte));
    doc.on('end', () => resolver(Buffer.concat(partes)));
    doc.on('error', rejeitar);

    const F = registrarFontes(doc);
    const logo = carregarLogo();
    const largura = doc.page.width - L * 2;

    let rotuloCabecalho = 'Ficha da obra';
    let textoDaObraEmAndamento = false;


    // ---------- Cabeçalho de cada página ----------
    const desenharCabecalho = () => {
      doc
        .save()
        .rect(0, 0, doc.page.width, T.pagina.alturaFaixa)
        .fill(T.cores.primaria)
        .restore();

      const yLogo = 30;

      if (logo) {
        doc.image(logo, L, yLogo, { fit: [T.logo.largura, T.logo.altura] });
      } else {
        doc
          .font(F.uiNegrito)
          .fontSize(15)
          .fillColor(T.cores.primaria)
          .text('Panorama Litterarium', L, yLogo + 8, {
            width: largura / 2,
            lineBreak: false,
          });
      }

      doc.font(F.ui).fontSize(T.tamanhos.cabecalho).fillColor(T.cores.suave);
      doc.text(
        truncar(doc, rotuloCabecalho, largura * 0.5),
        L + largura / 2,
        yLogo + 13,
        { width: largura / 2, align: 'right', lineBreak: false },
      );

      const yLinha = yLogo + T.logo.altura + 14;
      doc
        .save()
        .moveTo(L, yLinha)
        .lineTo(L + largura, yLinha)
        .lineWidth(0.8)
        .strokeColor(T.cores.linha)
        .stroke()
        .restore();

      doc.x = L;
      doc.y = doc.page.margins.top;
    };

    desenharCabecalho(); // 1ª página (o evento não dispara para ela)
    rotuloCabecalho = dados.titulo; // páginas seguintes mostram o título da obra


    // Controla a recuperação da formatação durante a paginação.
    doc.on('pageAdded', () => {
      desenharCabecalho();

      if (textoDaObraEmAndamento) {
        doc
          .font(F.corpo)
          .fontSize(T.tamanhos.corpo)
          .fillColor(T.cores.texto);
      }
    });

    // ---------- Blocos reutilizáveis ----------
    const kicker = (texto: string) => {
      doc
        .font(F.uiNegrito)
        .fontSize(T.tamanhos.kicker)
        .fillColor(T.cores.primaria)
        .text(texto.toUpperCase(), L, doc.y, { width: largura, characterSpacing: 1.6 });
      doc.moveDown(0.5);
    };

    const titulo = (texto: string, tamanho: number) => {
      doc
        .font(F.corpoNegrito)
        .fontSize(tamanho)
        .fillColor(T.cores.texto)
        .text(texto, L, doc.y, { width: largura, lineGap: 2 });
    };

    const divisor = () => {
      doc
        .save()
        .moveTo(L, doc.y)
        .lineTo(L + largura, doc.y)
        .lineWidth(0.8)
        .strokeColor(T.cores.linha)
        .stroke()
        .restore();
    };

    const cartao = (
      linhas: Linha[],
      estilo: { fundo: string; borda: string },
      tituloCartao?: string,
    ) => {
      const padding = 16;
      const padV = 7;
      const colRotulo = 118;
      const gap = 12;
      const xValor = L + padding + colRotulo + gap;
      const larguraValor = largura - padding * 2 - colRotulo - gap;

      const alturas = linhas.map((linha) => {
        if (linha.situacao) return 20 + padV * 2;
        doc.font(F.ui).fontSize(T.tamanhos.valor);
        return (
          Math.max(doc.heightOfString(linha.valor || '—', { width: larguraValor }), 16) +
          padV * 2
        );
      });

      const alturaTitulo = tituloCartao ? 28 : 0;
      const total = 10 + alturaTitulo + alturas.reduce((a, b) => a + b, 0) + 10;

      if (doc.y + total > doc.page.maxY()) doc.addPage();

      const y0 = doc.y;

      doc
        .save()
        .lineWidth(0.8)
        .roundedRect(L, y0, largura, total, 10)
        .fillAndStroke(estilo.fundo, estilo.borda)
        .restore();

      let y = y0 + 10;

      if (tituloCartao) {
        doc
          .font(F.uiNegrito)
          .fontSize(T.tamanhos.kicker)
          .fillColor(T.cores.primaria)
          .text(tituloCartao.toUpperCase(), L + padding, y + 8, {
            width: largura - padding * 2,
            characterSpacing: 1.4,
            lineBreak: false,
          });
        y += alturaTitulo;
      }

      linhas.forEach((linha, indice) => {
        doc
          .font(F.uiNegrito)
          .fontSize(T.tamanhos.rotulo)
          .fillColor(T.cores.suave)
          .text(linha.rotulo.toUpperCase(), L + padding, y + padV + 3, {
            width: colRotulo,
            characterSpacing: 0.8,
            lineBreak: false,
          });

        if (linha.situacao) {
          const cores =
            T.cores.situacao[linha.situacao.chave] ?? T.cores.situacao.PENDENTE;
          const rotulo = linha.situacao.texto.toUpperCase();

          doc.font(F.uiNegrito).fontSize(9.5);
          const larguraPilula = doc.widthOfString(rotulo, { characterSpacing: 0.6 }) + 22;

          doc
            .save()
            .roundedRect(xValor, y + padV, larguraPilula, 20, 10)
            .fill(cores.fundo)
            .restore();

          doc
            .font(F.uiNegrito)
            .fontSize(9.5)
            .fillColor(cores.texto)
            .text(rotulo, xValor + 11, y + padV + 5.5, {
              characterSpacing: 0.6,
              lineBreak: false,
            });
        } else {
          doc
            .font(F.ui)
            .fontSize(T.tamanhos.valor)
            .fillColor(T.cores.texto)
            .text(linha.valor || '—', xValor, y + padV, { width: larguraValor });
        }

        if (indice < linhas.length - 1) {
          doc
            .save()
            .moveTo(L + padding, y + alturas[indice])
            .lineTo(L + largura - padding, y + alturas[indice])
            .lineWidth(0.5)
            .strokeColor(estilo.borda)
            .stroke()
            .restore();
        }

        y += alturas[indice];
      });

      doc.x = L;
      doc.y = y0 + total + 14;
    };

    const aviso = (texto: string) => {
      const padding = 16;

      doc.font(F.uiItalico).fontSize(10.5);
      const altura = doc.heightOfString(texto, { width: largura - padding * 2 }) + 24;

      if (doc.y + altura > doc.page.maxY()) doc.addPage();

      const y0 = doc.y;

      doc
        .save()
        .lineWidth(0.8)
        .roundedRect(L, y0, largura, altura, 8)
        .fillAndStroke(T.cores.aviso.fundo, T.cores.aviso.borda)
        .restore();

      doc
        .font(F.uiItalico)
        .fontSize(10.5)
        .fillColor(T.cores.aviso.texto)
        .text(texto, L + padding, y0 + 12, { width: largura - padding * 2 });

      doc.x = L;
      doc.y = y0 + altura + 14;
    };

    const corpoDoTexto = () => {
      const texto = limparTexto(dados.texto).trim();

      if (!texto) {
        doc
          .font(F.corpoItalico)
          .fontSize(T.tamanhos.corpo)
          .fillColor(T.cores.suave)
          .text('Esta obra não possui texto.', L, doc.y, {
            width: largura,
          });

        return;
      }

      textoDaObraEmAndamento = true;

      try {
        doc
          .font(F.corpo)
          .fontSize(T.tamanhos.corpo)
          .fillColor(T.cores.texto)
          .text(texto, L, doc.y, {
            width: largura,
            align: 'left',
            lineGap: 5,
          });
      } finally {
        textoDaObraEmAndamento = false;
      }
    };

    // ---------- Conteúdo ----------
    const linhasObra: Linha[] = [
      ...(dados.concurso ? [{ rotulo: 'Concurso', valor: dados.concurso }] : []),
      { rotulo: 'Categoria', valor: dados.categoria },
      { rotulo: 'Situação', situacao: { texto: dados.situacao, chave: dados.situacaoChave } },
      ...(dados.motivoDesclassificacao ? [{ rotulo: 'Justificativa', valor: dados.motivoDesclassificacao }] : []),
      ...(dados.triadoEm ? [{ rotulo: 'Triagem', valor: dados.triadoEm }] : []),
      { rotulo: 'Gerado em', valor: dados.geradoEm },
    ];

    kicker('Ficha da obra');
    titulo(dados.titulo, T.tamanhos.titulo);
    doc.moveDown(0.9);

    cartao(linhasObra, { fundo: T.cores.fundoCartao, borda: T.cores.linha });

    if (dados.autorVisivel) {
      // Concurso encerrado: ficha completa, com os dados do autor, em página própria
      const autor = dados.autor;

      cartao(
        autor
          ? [
            { rotulo: 'Nome', valor: autor.nome },
            ...(autor.pseudonimo ? [{ rotulo: 'Pseudônimo', valor: autor.pseudonimo }] : []),
            { rotulo: 'E-mail', valor: autor.email },
            ...(autor.telefone ? [{ rotulo: 'Telefone', valor: autor.telefone }] : []),
          ]
          : [{ rotulo: 'Autor', valor: 'Não identificado' }],
        { fundo: T.cores.primariaClara, borda: T.cores.primariaBorda },
        'Dados do autor',
      );

      doc
        .font(F.uiItalico)
        .fontSize(10)
        .fillColor(T.cores.suave)
        .text('O texto da obra começa na próxima página.', L, doc.y, { width: largura });

      doc.addPage();

      kicker('Texto da obra');
      titulo(dados.titulo, T.tamanhos.tituloTexto);
      doc.moveDown(0.6);
      divisor();
      doc.moveDown(0.9);
      corpoDoTexto();
    } else {
      // Concurso em andamento: autor oculto, texto logo abaixo da ficha
      aviso(
        'A identificação do autor fica disponível somente após a finalização do concurso.',
      );

      kicker('Texto da obra');
      divisor();
      doc.moveDown(0.9);
      corpoDoTexto();
    }

    // ---------- Rodapé com numeração ----------
    const intervalo = doc.bufferedPageRange();

    for (let i = intervalo.start; i < intervalo.start + intervalo.count; i++) {
      doc.switchToPage(i);

      // zera a margem inferior só para escrever o rodapé sem criar página nova
      const margemBase = doc.page.margins.bottom;
      doc.page.margins.bottom = 0;

      const y = doc.page.height - 44;

      doc
        .save()
        .moveTo(L, y - 10)
        .lineTo(L + largura, y - 10)
        .lineWidth(0.8)
        .strokeColor(T.cores.linha)
        .stroke()
        .restore();

      doc.font(F.ui).fontSize(T.tamanhos.rodape).fillColor(T.cores.suave);

      doc.text(
        truncar(doc, `Panorama Litterarium · ${dados.concurso}`, largura * 0.7),
        L,
        y,
        { width: largura * 0.7, align: 'left', lineBreak: false },
      );

      doc.text(`Página ${i + 1} de ${intervalo.count}`, L + largura * 0.7, y, {
        width: largura * 0.3,
        align: 'right',
        lineBreak: false,
      });

      doc.page.margins.bottom = margemBase;
    }

    doc.end();
  });
}