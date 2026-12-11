import { Expose, Transform, Type } from "class-transformer";

export class ParticipantePerfilResponseDTO {

    @Expose()
    @Transform(({ value }) => value?.toString())
    id!: string;

    @Expose()
    nome?: string | null;

    @Expose()
    cpf?: string | null;

    @Expose()
    tel?: string | null;

    @Expose()
    usuario?: {
        email?: string;
    };
}

export class ParticipanteDadosResponseDTO {

    @Expose()
    @Transform(({ value }) => value?.toString())
    id!: string;

    @Expose()
    pseudonimo?: string | null;

    @Expose()
    @Type(() => ParticipantePerfilResponseDTO)
    perfil?: ParticipantePerfilResponseDTO;
}

export class CategoriaSubmissaoResponseDTO {

    @Expose()
    @Transform(({ value }) => (value !== undefined && value !== null ? Number(value) : value))
    id!: number;

    @Expose()
    nome?: string;
}

export class ObraSubmissaoResponseDTO {

    @Expose()
    @Transform(({ value }) => value?.toString())
    id!: string;

    @Expose()
    titulo?: string | null;

    @Expose()
    tema?: string | null;

    @Expose()
    texto?: string | null;
}

export class SubmissaoInscricaoResponseDTO {

    @Expose()
    @Transform(({ value }) => value?.toString())
    id!: string;

    @Expose()
    status?: string;

    @Expose()
    @Type(() => CategoriaSubmissaoResponseDTO)
    categoria?: CategoriaSubmissaoResponseDTO;

    @Expose()
    @Type(() => ObraSubmissaoResponseDTO)
    obra?: ObraSubmissaoResponseDTO;
}

export class ParticipanteInscricaoResponseDTO {

    @Expose()
    @Transform(({ value }) => value?.toString())
    id!: string;

    @Expose()
    @Transform(({ value }) => (value !== undefined && value !== null ? value.toString() : undefined))
    concursoId?: string;

    @Expose()
    status!: string;

    @Expose()
    statusPagamento?: string;

    @Expose()
    telefoneContato?: string | null;

    @Expose()
    @Type(() => ParticipanteDadosResponseDTO)
    participante?: ParticipanteDadosResponseDTO;

    @Expose()
    @Type(() => SubmissaoInscricaoResponseDTO)
    submissao?: SubmissaoInscricaoResponseDTO[];
}