import { Injectable } from "@nestjs/common";
import { PrismaService } from "src/prisma/prisma.service";
import { InscricaoMapper } from "../mapper/inscricao.mapper";
import { ParticipanteInscricaoResponseDTO } from "../dto/response/inscricao.response.dto";

@Injectable()
export class InscricaoServiceFindAll {

    constructor(private readonly prismaService: PrismaService) {}

    async findAllByParticipante(participanteId: bigint): Promise<ParticipanteInscricaoResponseDTO[]> {

        const inscricoes = await this.prismaService.inscricao.findMany({
            where: { participanteId },
            orderBy: { createdAt: 'desc' },
            include: {
                concurso: true,
                submissao: { include: { obra: true, categoria: true } },
            },
        });

        return InscricaoMapper.toDTOList(ParticipanteInscricaoResponseDTO, inscricoes);
    }
}
