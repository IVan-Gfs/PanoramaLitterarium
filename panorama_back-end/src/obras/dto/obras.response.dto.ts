import { Expose, Transform } from "class-transformer";
import { ParticipanteResponseDTO } from "src/participante/dto/participante.response.dto";
import { PerfilResponseDTO } from "src/perfil/dto/perfil.response.dto";

export class ObrasResponseDTO {
    @Expose()
    @Transform(({ value }) => value?.toString())
    id!: string | null;

    @Expose()
    titulo?: string;

    @Expose()
    texto?: string;

    @Expose()
    situacao?: string;

    @Expose()
    participante!: ParticipanteResponseDTO;

    @Expose()
    perfil!: PerfilResponseDTO;
}