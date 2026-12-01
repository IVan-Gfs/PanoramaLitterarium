import { Expose, Transform, Type } from "class-transformer";
import { ConcursoBaseReponseDTO } from "src/concursos/dto/response/consurso.base.dto";
import { CategoriaResponseDTO } from "src/categoria/dto/categoria.response.dto";

// Os tipos com "| null" evitam a conversão implícita antes do @Transform (mesmo padrão dos outros DTOs)
const paraString = ({ value }: { value: any }) => value?.toString();
const paraISO = ({ value }: { value: any }) => (value instanceof Date ? value.toISOString() : value);

export class ObraResponseDTO {
    @Expose()
    @Transform(paraString)
    id!: string | null;

    @Expose()
    titulo?: string | null;

    @Expose()
    tema?: string | null;

    @Expose()
    texto?: string | null;
}

export class SubmissaoResponseDTO {
    @Expose()
    @Transform(paraString)
    id!: string | null;

    @Expose()
    status?: string | null;

    @Expose()
    @Transform(paraISO)
    createdAt?: string | null;

    @Expose()
    @Type(() => ObraResponseDTO)
    obra?: ObraResponseDTO;

    @Expose()
    @Type(() => CategoriaResponseDTO)
    categoria?: CategoriaResponseDTO;
}

export class InscricaoConcursoDTO extends ConcursoBaseReponseDTO {
    @Expose()
    status?: string | null;

    @Expose()
    @Transform(paraISO)
    prazoInscricao?: string | null;

    @Expose()
    @Transform(({ value }) => (value == null ? null : Number(value.toString())))
    taxaInscricao?: number | null;
}

export class InscricaoResponseDTO {
    @Expose()
    @Transform(paraString)
    id!: string | null;

    @Expose()
    @Transform(paraString)
    concursoId?: string | null;

    @Expose()
    telefoneContato?: string | null;

    @Expose()
    status?: string | null;

    @Expose()
    statusPagamento?: string | null;

    @Expose()
    @Transform(paraISO)
    createdAt?: string | null;

    @Expose()
    @Type(() => InscricaoConcursoDTO)
    concurso?: InscricaoConcursoDTO;

    @Expose()
    @Type(() => SubmissaoResponseDTO)
    submissao?: SubmissaoResponseDTO[];
}
