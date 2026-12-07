import { Injectable } from "@nestjs/common";
import { PrismaService } from "src/prisma/prisma.service";
import { CategoriaResponseDTO } from "../dto/categoria.response.dto";
import { CategoriaMapper } from "../mapper/categoria.mapper";


@Injectable()
export class categoriaConcursoServiceFindAll {
    constructor(private readonly prismaService: PrismaService){}

    async findAll(idConcurso: number): Promise<CategoriaResponseDTO[]>{

        const categorias = await this.prismaService.categoria.findMany({
            where: {
                categoriaConcurso: {
                    some: {
                        concursoId: idConcurso
                    }
                }
            }
        });

        return CategoriaMapper.toDTOList(categorias);
    }
}