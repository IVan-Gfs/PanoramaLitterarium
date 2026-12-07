import { BadRequestException } from '@nestjs/common';
import { SubmissaoStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  CAMPOS_ORDENACAO,
  PAGE_SIZE_MAXIMO,
  PAGE_SIZE_PADRAO,
  type CampoOrdenacao,
} from '../constants/obras.constants';

// Mesmo formato de query que o front já usa nas outras listagens
export class ListarObrasTriagemDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(PAGE_SIZE_MAXIMO)
  pageSize: number = PAGE_SIZE_PADRAO;

  // O front envia "props", aqui é só aceito (não é usado)
  @IsOptional()
  @IsString()
  props?: string;

  @IsOptional()
  @IsIn(['asc', 'desc'])
  order: 'asc' | 'desc' = 'asc';

  @IsOptional()
  @IsIn(CAMPOS_ORDENACAO)
  orderBy: CampoOrdenacao = 'titulo';

  @IsOptional()
  @IsString()
  @MaxLength(180)
  searchTerm?: string;

  // JSON: {"concursoId":3,"situacao":"PENDENTE","categoriaId":2}
  @IsOptional()
  @IsString()
  filters?: string;

  // Alternativa: mandar o concursoId direto na query (?concursoId=3)
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  concursoId?: number;
}

export interface FiltrosTriagem {
  concursoId: number;
  situacao?: SubmissaoStatus;
  categoriaId?: number;
}

function inteiroPositivo(valor: unknown, campo: string): number {
  const numero = Number(valor);
  if (!Number.isInteger(numero) || numero < 1) {
    throw new BadRequestException(`"${campo}" inválido.`);
  }
  return numero;
}

export function parseFiltrosTriagem(
  raw?: string,
  concursoIdQuery?: number,
): FiltrosTriagem {
  let bruto: Record<string, unknown> = {};

  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error();
      }
      bruto = parsed as Record<string, unknown>;
    } catch {
      throw new BadRequestException('Parâmetro "filters" inválido.');
    }
  }

  const concursoIdOrigem = concursoIdQuery ?? bruto.concursoId;
  if (concursoIdOrigem == null) {
    throw new BadRequestException('Informe o concursoId.');
  }

  const filtros: FiltrosTriagem = {
    concursoId: inteiroPositivo(concursoIdOrigem, 'concursoId'),
  };

  if (bruto.situacao != null && bruto.situacao !== '') {
    if (!Object.values(SubmissaoStatus).includes(bruto.situacao as SubmissaoStatus)) {
      throw new BadRequestException('"situacao" inválida.');
    }
    filtros.situacao = bruto.situacao as SubmissaoStatus;
  }

  if (bruto.categoriaId != null && bruto.categoriaId !== '') {
    filtros.categoriaId = inteiroPositivo(bruto.categoriaId, 'categoriaId');
  }

  return filtros;
}