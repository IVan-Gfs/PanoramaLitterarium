import { IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class SubmissaoCreateDto {

  @IsOptional()
  @IsString()
  titulo?: string;

  @IsNotEmpty({ message: 'O texto da obra deve ser informado' })
  @IsString()
  texto!: string;

  @IsOptional()
  @IsString()
  tema?: string;

  @IsNotEmpty({ message: 'A categoria da obra deve ser informada' })
  @IsInt()
  categoriaId!: number;
}
