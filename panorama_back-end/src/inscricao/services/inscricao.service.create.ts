import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
} from "@nestjs/common";

import { InscricaoStatus, Prisma } from "@prisma/client";
import { PrismaService } from "src/prisma/prisma.service";
import { InscricaoCreateDto } from "../dto/request/inscricao.create.dto";
import { InscricaoMapper } from "../mapper/inscricao.mapper";
import { validarConcursoAberto } from "../inscricao.rules";
import { ParticipanteInscricaoResponseDTO } from "../dto/response/inscricao.response.dto";

@Injectable()
export class InscricaoServiceCreate {

    constructor(
        private readonly prismaService: PrismaService
    ) {}

    async create(
        concursoId: number,
        participanteId: bigint,
        request: InscricaoCreateDto
    ): Promise<ParticipanteInscricaoResponseDTO> {

        if (!request.obras?.length) {
            throw new BadRequestException(
                "Informe ao menos uma obra para inscrição."
            );
        }

        const cpf = request.cpf.replace(/\D/g, "");
        const telefone = request.telefoneContato.replace(/\D/g, "");

        if (cpf.length !== 11) {
            throw new BadRequestException("CPF inválido.");
        }

        if (telefone.length < 10 || telefone.length > 11) {
            throw new BadRequestException("Telefone inválido.");
        }

        // Impede duas obras na mesma categoria no mesmo envio.
        const categoriasEnviadas = request.obras.map(
            obra => obra.categoriaId
        );

        if (new Set(categoriasEnviadas).size !== categoriasEnviadas.length) {
            throw new BadRequestException(
                "Não é permitido enviar mais de uma obra na mesma categoria."
            );
        }

        try {
            const resultado = await this.prismaService.$transaction(
                async (tx) => {

                    const concurso = await tx.concurso.findUnique({
                        where: {
                            id: BigInt(concursoId),
                        },
                        include: {
                            categoriaConcurso: true,
                        },
                    });

                    if (!concurso) {
                        throw new NotFoundException(
                            "Concurso não encontrado."
                        );
                    }

                    validarConcursoAberto(concurso);

                    const participante = await tx.participante.findUnique({
                        where: {
                            id: participanteId,
                        },
                        include: {
                            perfil: {
                                include: {
                                    usuario: true,
                                },
                            },
                        },
                    });

                    if (!participante) {
                        throw new NotFoundException(
                            "Participante não encontrado."
                        );
                    }

                    // Verifica se o CPF já pertence a outro perfil.
                    const cpfExistente = await tx.perfil.findFirst({
                        where: {
                            cpf,
                            id: {
                                not: participante.perfilId,
                            },
                        },
                    });

                    if (cpfExistente) {
                        throw new ConflictException(
                            "Este CPF já está cadastrado."
                        );
                    }

                    // Atualiza os dados pessoais.
                    await tx.perfil.update({
                        where: {
                            id: participante.perfilId,
                        },
                        data: {
                            nome: request.nome.trim(),
                            cpf,
                            tel: telefone,
                        },
                    });

                    // Atualiza o pseudônimo.
                    await tx.participante.update({
                        where: {
                            id: participanteId,
                        },
                        data: {
                            pseudonimo: request.pseudonimo?.trim() || null,
                        },
                    });

                    const existente = await tx.inscricao.findUnique({
                        where: {
                            concursoId_participanteId: {
                                concursoId: concurso.id,
                                participanteId,
                            },
                        },
                    });

                    // Cria, reativa se cancelada ou reaproveita a inscrição existente para novas categorias.
                    const inscricao = !existente
                        ? await tx.inscricao.create({
                            data: {
                                concursoId: concurso.id,
                                participanteId,
                                telefoneContato: telefone,
                            },
                        })
                        : existente.status === InscricaoStatus.CANCELADA
                            ? await tx.inscricao.update({
                                where: {
                                    id: existente.id,
                                },
                                data: {
                                    status: InscricaoStatus.CONFIRMADA,
                                    telefoneContato: telefone,
                                },
                            })
                            : await tx.inscricao.update({
                                where: {
                                    id: existente.id,
                                },
                                data: {
                                    telefoneContato:
                                        existente.telefoneContato || telefone,
                                },
                            });

                    // Confere se todas as categorias pertencem ao concurso.
                    const categoriasValidas = new Set(
                        concurso.categoriaConcurso.map(
                            categoria => categoria.categoriaId.toString()
                        )
                    );

                    for (const obraRequest of request.obras) {

                        if (!categoriasValidas.has(
                            String(obraRequest.categoriaId)
                        )) {
                            throw new BadRequestException(
                                `A categoria ${obraRequest.categoriaId} não pertence a este concurso.`
                            );
                        }

                        const categoriaId = BigInt(
                            obraRequest.categoriaId
                        );

                        // Impede submissão duplicada em categoria já utilizada.
                        const jaEnviada = await tx.submissao.findUnique({
                            where: {
                                inscricaoId_categoriaId: {
                                    inscricaoId: inscricao.id,
                                    categoriaId,
                                },
                            },
                        });

                        if (jaEnviada) {
                            throw new ConflictException(
                                "Você já enviou uma obra nesta categoria."
                            );
                        }

                        // Cria a obra.
                        const obra = await tx.obra.create({
                            data: {
                                titulo: obraRequest.titulo?.trim() || null,
                                tema: obraRequest.tema?.trim() || null,
                                texto: obraRequest.texto.trim(),
                                participanteId,
                            },
                        });

                        // Cria a submissão relacionada à obra.
                        await tx.submissao.create({
                            data: {
                                obraId: obra.id,
                                inscricaoId: inscricao.id,
                                categoriaId,
                            },
                        });
                    }

                    // Retorna os dados completos da inscrição.
                    return tx.inscricao.findUniqueOrThrow({
                        where: {
                            id: inscricao.id,
                        },
                        include: {
                            concurso: true,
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
                }
            );

            // Mapeia o resultado para o DTO de resposta.
            return InscricaoMapper.toDTO(
                ParticipanteInscricaoResponseDTO,
                {
                    ...resultado,
                    participante: {
                        nome: resultado.participante.perfil.nome,
                        cpf: resultado.participante.perfil.cpf,
                        tel: resultado.participante.perfil.tel,
                        pseudonimo: resultado.participante.pseudonimo,
                        email: resultado.participante.perfil.usuario.email,
                    },
                }
            );

        } catch (error) {

            if (
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === "P2002"
            ) {
                throw new ConflictException(
                    "Já existe um cadastro com esses dados."
                );
            }

            throw error;
        }
    }
}