
import {
    IsArray,
    IsInt,
    IsNotEmpty,
    IsOptional,
    IsString,
    Min,
    ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";

export class ObraInscricaoCreateDto {

    @IsOptional()
    @IsString()
    titulo?: string;

    @IsString()
    @IsNotEmpty()
    texto!: string;

    @IsInt()
    @Min(1)
    categoriaId!: number;

    @IsOptional()
    @IsString()
    tema?: string;
}

export class InscricaoCreateDto {

    @IsString()
    @IsNotEmpty()
    nome!: string;

    @IsString()
    @IsNotEmpty()
    cpf!: string;

    @IsString()
    @IsNotEmpty()
    telefoneContato!: string;

    @IsOptional()
    @IsString()
    pseudonimo?: string;

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => ObraInscricaoCreateDto)
    obras!: ObraInscricaoCreateDto[];
}
