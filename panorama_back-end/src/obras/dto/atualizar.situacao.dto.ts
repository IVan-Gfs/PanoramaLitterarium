import { SubmissaoStatus } from '@prisma/client';
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength, ValidateIf } from 'class-validator';

// A triagem só decide entre aprovar e desclassificar
export const SITUACOES_DECISAO = [
  SubmissaoStatus.APROVADA,
  SubmissaoStatus.DESCLASSIFICADA,
] as const;

export class AtualizarSituacaoDto {
  @IsIn(SITUACOES_DECISAO)
  situacao!: (typeof SITUACOES_DECISAO)[number];

  @ValidateIf((o) => o.situacao === SubmissaoStatus.DESCLASSIFICADA)
  @IsString()
  @IsNotEmpty({ message: 'Informe o motivo da desclassificação.' })
  @MaxLength(2000)
  motivo?: string;
}