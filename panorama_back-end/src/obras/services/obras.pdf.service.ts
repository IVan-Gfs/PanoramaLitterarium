import { Injectable, NotFoundException } from '@nestjs/common';
import { ZipArchive } from 'archiver';
import type { Response } from 'express';
// Ajuste o caminho para o seu PrismaService
import { PrismaService } from '../../prisma/prisma.service';
import { SELECT_PDF } from '../constants/obras.pdf.constants';
import { nomeArquivoPdf, slug, toDadosPdf } from '../mapper/obras.pdf.mapper';
import { renderizarPdf } from './obras.pdf.renderer';

export interface ArquivoPdf {
  nome: string;
  buffer: Buffer;
  concurso: string;
}

@Injectable()
export class ObrasPdfService {
  constructor(private readonly prisma: PrismaService) {}

  // Só gera obras de concursos da organização logada
  private async gerar(ids: number[], organizacaoId: bigint): Promise<ArquivoPdf[]> {
    const submissoes = await this.prisma.submissao.findMany({
      where: {
        id: { in: [...new Set(ids)].map((id) => BigInt(id)) },
        inscricao: { concurso: { organizacaoId } },
      },
      select: SELECT_PDF,
      orderBy: { id: 'asc' },
    });

    const geradoEm = new Date();
    const arquivos: ArquivoPdf[] = [];

    for (const submissao of submissoes) {
      const dados = toDadosPdf(submissao, geradoEm);

      arquivos.push({
        nome: nomeArquivoPdf(dados.titulo, submissao.id),
        buffer: await renderizarPdf(dados),
        concurso: dados.concurso,
      });
    }

    return arquivos;
  }

  async gerarPdf(submissaoId: number, organizacaoId: bigint): Promise<ArquivoPdf> {
    const [arquivo] = await this.gerar([submissaoId], organizacaoId);

    if (!arquivo) throw new NotFoundException('Obra não encontrada.');
    return arquivo;
  }

  // Monta o .zip em memória e envia direto na resposta
  async enviarZip(ids: number[], organizacaoId: bigint, res: Response) {
    const arquivos = await this.gerar(ids, organizacaoId);

    if (arquivos.length === 0) {
      throw new NotFoundException('Nenhuma obra encontrada.');
    }

    const nomeZip = `obras-${slug(arquivos[0].concurso, 40) || 'concurso'}.zip`;

    res.set({
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="${nomeZip}"`,
    });

    const zip = new ZipArchive({zlib: { level: 1 },});
    zip.on('error', (erro) => res.destroy(erro));
    zip.pipe(res);

    for (const arquivo of arquivos) {
      zip.append(arquivo.buffer, { name: arquivo.nome });
    }

    await zip.finalize();
  }
}