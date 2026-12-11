import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { InscricaoStatus, Prisma } from "@prisma/client";
import { PrismaService } from "src/prisma/prisma.service";
import { SubmissaoCreateDto } from "../dto/request/submissao.create.dto";
import { InscricaoMapper } from "../mapper/inscricao.mapper";
import { validarConcursoAberto } from "../inscricao.rules";
import { SubmissaoInscricaoResponseDTO } from "../dto/response/inscricao.response.dto";

@Injectable()
export class InscricaoServiceSubmit {

    constructor(private readonly prismaService: PrismaService) {}

    async submit(
        inscricaoId: number,
        participanteId: bigint,
        submissaoRequest: SubmissaoCreateDto
    ): Promise<SubmissaoInscricaoResponseDTO> {

        const categoriaId = BigInt(submissaoRequest.categoriaId);

        const inscricao = await this.prismaService.inscricao.findUnique({
            where: { id: BigInt(inscricaoId) },
            include: { concurso: { include: { categoriaConcurso: true } } },
        });

        if (!inscricao) {
            throw new NotFoundException('Inscrição não encontrada');
        }

        if (inscricao.participanteId !== participanteId) {
            throw new ForbiddenException('Esta inscrição não pertence a você');
        }

        if (inscricao.status === InscricaoStatus.CANCELADA) {
            throw new BadRequestException('Esta inscrição foi cancelada');
        }

        validarConcursoAberto(inscricao.concurso);

        const categoriaDoConcurso = inscricao.concurso.categoriaConcurso
            .some((cc) => cc.categoriaId === categoriaId);

        if (!categoriaDoConcurso) {
            throw new BadRequestException('A categoria informada não pertence a este concurso');
        }

        const jaEnviada = await this.prismaService.submissao.findUnique({
            where: { inscricaoId_categoriaId: { inscricaoId: inscricao.id, categoriaId } },
        });

        if (jaEnviada) {
            throw new ConflictException('Você já enviou uma obra nesta categoria');
        }

        try {
            const submissao = await this.prismaService.$transaction(async (tx) => {

                const obra = await tx.obra.create({
                    data: {
                        titulo: submissaoRequest.titulo,
                        tema: submissaoRequest.tema,
                        texto: submissaoRequest.texto,
                        participanteId,
                    },
                });
                return tx.submissao.create({
                    data: { obraId: obra.id, inscricaoId: inscricao.id, categoriaId },
                    include: { obra: true, categoria: true },
                });
            });

            return InscricaoMapper.toDTO(SubmissaoInscricaoResponseDTO, submissao);

        } catch (error) {
            if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
                throw new ConflictException('Você já enviou uma obra nesta categoria');
            }
            throw error;
        }
    }
}
