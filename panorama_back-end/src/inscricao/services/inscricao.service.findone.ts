
import { Injectable } from "@nestjs/common";
import { PrismaService } from "src/prisma/prisma.service";
import { ParticipanteInscricaoResponseDTO } from "../dto/response/inscricao.response.dto";
import { InscricaoMapper } from "../mapper/inscricao.mapper";

@Injectable()
export class InscricaoServiceFindOne {

    constructor(private readonly prismaService: PrismaService) {}

    // Retorna null quando o participante ainda não está inscrito no concurso
    async findByConcurso(
        concursoId: number,
        participanteId: bigint
    ): Promise<ParticipanteInscricaoResponseDTO | null> {

        const inscricao = await this.prismaService.inscricao.findUnique({
            where: {
                concursoId_participanteId: {
                    concursoId: BigInt(concursoId),
                    participanteId,
                },
            },
            include: {
                participante: {
                    include: {
                        perfil: {
                            include: {
                                usuario: true,
                            },
                        },
                    },
                },
                submissao: {
                    include: {
                        obra: true,
                        categoria: true,
                    },
                },
            },
        });

        return inscricao
            ? InscricaoMapper.toDTO(
                ParticipanteInscricaoResponseDTO,
                inscricao
            )
            : null;
    }
}
