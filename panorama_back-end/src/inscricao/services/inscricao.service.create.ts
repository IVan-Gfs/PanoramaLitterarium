import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { InscricaoStatus } from "@prisma/client";
import { PrismaService } from "src/prisma/prisma.service";
import { InscricaoResponseDTO } from "../dto/response/inscricao.response.dto";
import { InscricaoMapper } from "../mapper/inscricao.mapper";
import { validarConcursoAberto } from "../inscricao.rules";

@Injectable()
export class InscricaoServiceCreate {

    constructor(private readonly prismaService: PrismaService) {}

    async create(concursoId: number, participanteId: bigint, telefoneContato: string): Promise<InscricaoResponseDTO> {

        const concurso = await this.prismaService.concurso.findUnique({
            where: { id: BigInt(concursoId) },
        });

        if (!concurso) {
            throw new NotFoundException('Concurso não encontrado');
        }

        validarConcursoAberto(concurso);

        const existente = await this.prismaService.inscricao.findUnique({
            where: {
                concursoId_participanteId: { concursoId: concurso.id, participanteId },
            },
        });

        if (existente && existente.status !== InscricaoStatus.CANCELADA) {
            throw new ConflictException('Você já está inscrito neste concurso');
        }

        // Inscrição cancelada anteriormente é reativada (o par concurso/participante é único)
        const inscricao = existente
            ? await this.prismaService.inscricao.update({
                where: { id: existente.id },
                data: { status: InscricaoStatus.CONFIRMADA, telefoneContato },
            })
            : await this.prismaService.inscricao.create({
                data: { concursoId: concurso.id, participanteId, telefoneContato },
            });

        return InscricaoMapper.toDTO(InscricaoResponseDTO, inscricao);
    }
}
