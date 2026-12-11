import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { InscricaoStatus } from "@prisma/client";
import { PrismaService } from "src/prisma/prisma.service";
import { InscricaoMapper } from "../mapper/inscricao.mapper";
import { ParticipanteInscricaoResponseDTO } from "../dto/response/inscricao.response.dto";

@Injectable()
export class InscricaoServiceCancel {

    constructor(private readonly prismaService: PrismaService) {}

    async cancel(inscricaoId: number, participanteId: bigint): Promise<ParticipanteInscricaoResponseDTO> {

        const inscricao = await this.prismaService.inscricao.findUnique({
            where: { id: BigInt(inscricaoId) },
        });

        if (!inscricao) {
            throw new NotFoundException('Inscrição não encontrada');
        }

        if (inscricao.participanteId !== participanteId) {
            throw new ForbiddenException('Esta inscrição não pertence a você');
        }

        if (inscricao.status === InscricaoStatus.CANCELADA) {
            throw new BadRequestException('Esta inscrição já foi cancelada');
        }

        const atualizada = await this.prismaService.inscricao.update({
            where: { id: inscricao.id },
            data: { status: InscricaoStatus.CANCELADA },
        });

        return InscricaoMapper.toDTO(ParticipanteInscricaoResponseDTO, atualizada);
    }
}
