import { Injectable } from "@nestjs/common";
import { PrismaService } from "src/prisma/prisma.service";
import { ConcursoListOrgDTO } from "../dto/response/concurso.list.org.dto";
import { Page } from "src/commons/pagination/page.sistema";
import { Pageable } from "src/commons/pagination/page.response";
import { orderFieldsConcurso, searchFieldsConcurso } from "../constants/concurso.constants";
import { ConcursoMapper } from "../mapper/concurso.mapper";

@Injectable()
export class ConcursoServiceOrgFindAll {

    constructor(private readonly prismaService: PrismaService){}

    async findAllByOrganizacao(
    organizacaoId: bigint,
    page: number,
    pageSize: number,
    props: string,
    order: 'ASC' | 'DESC',
    search?: string,
    orderBy?: string,
    categorias?: string,
    filters?: Record<string, any>
): Promise<Page<ConcursoListOrgDTO>> {

    
    const pageable = new Pageable(
        page,
        pageSize,
        props,
        order,
        orderBy,
        searchFieldsConcurso,
        orderFieldsConcurso
    );

    const categoriasArray = categorias
        ? categorias.split(',')
            .map(id => Number(id))
            .filter(id => !isNaN(id))
        : [];

    const where: any = {
        organizacaoId
    };

    // Pesquisa textual
    if (search) {
        where[pageable.props] = {
            contains: search,
        };
    }

    // Filtros dinâmicos
    const allowedFilters = [
        'gratuito',
        'premioEmDinheiro',
        'status'
    ];

    if (filters) {
        Object.entries(filters).forEach(([key, value]) => {

            if (
                allowedFilters.includes(key) &&
                value !== undefined &&
                value !== null &&
                value !== ''
            ) {
                where[key] = value;
            }

        });
    }

    // Filtro de categorias
    if (categoriasArray.length > 0) {
        where.categoriaConcurso = {
            some: {
                categoriaId: {
                    in: categoriasArray
                }
            }
        };
    }

    const [concursos, totalitems] = await Promise.all([

        this.prismaService.concurso.findMany({
            skip: pageable.offset,
            take: pageable.limit,
            include: {
                categoriaConcurso: {
                    include: {
                        categoria: true
                    }
                }
            },
            where,
            orderBy: {
                [pageable.orderBy]: pageable.order.toLowerCase()
            }
        }),

        this.prismaService.concurso.count({ where })

    ]);

    const concursosDTO = ConcursoMapper.toDTOList(
        ConcursoListOrgDTO,
        concursos
    );

    return Page.of(concursosDTO, totalitems, pageable);
}

}