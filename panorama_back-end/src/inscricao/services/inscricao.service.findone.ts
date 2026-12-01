import { Injectable } from "@nestjs/common";
import { PrismaService } from "src/prisma/prisma.service";
import { InscricaoResponseDTO } from "../dto/response/inscricao.response.dto";
import { InscricaoMapper } from "../mapper/inscricao.mapper";

@Injectable()
export class InscricaoServiceFindOne {

    constructor(private readonly prismaService: PrismaService) {}

    // Retorna null quando o participante ainda não está inscrito no concurso
    async findByConcurso(concursoId: number, participanteId: bigint): Promise<InscricaoResponseDTO | null> {

        const inscricao = await this.prismaService.inscricao.findUnique({
            where: {
                concursoId_participanteId: { concursoId: BigInt(concursoId), participanteId },
            },
            include: {
                submissao: { include: { obra: true, categoria: true } },
            },
        });

        return inscricao ? InscricaoMapper.toDTO(InscricaoResponseDTO, inscricao) : null;
    }
}
