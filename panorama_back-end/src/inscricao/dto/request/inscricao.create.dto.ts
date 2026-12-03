import { IsNotEmpty, IsString, Matches } from 'class-validator';

export class InscricaoCreateDto {

  @IsNotEmpty({ message: 'O telefone de contato deve ser informado' })
  @IsString()
  @Matches(/^\d{10,11}$/, { message: 'Telefone inválido: informe DDD + número (10 ou 11 dígitos)' })
  telefoneContato!: string;
}
