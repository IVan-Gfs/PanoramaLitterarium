import {
    Body,
    Controller,
    ForbiddenException,
    Get,
    Param,
    ParseIntPipe,
    Patch,
    Post,
    Query,
    Req,
    Res,
    UseGuards,
} from '@nestjs/common';
import JwtAccessGuard from 'src/auth/config/guard/jwt.access.guard';
import { ObrasTriagemService } from '../services/triagem.service';
import requestWithUser from 'src/auth/config/requestWithUser.interface';
import { ListarObrasTriagemDto } from '../dto/listagem.obras.dto';
import { ResumoTriagemDto } from '../dto/resumo.triagem.dto';
import { ConteudosObrasDto } from '../dto/obras.conteudo.dto';
import { AtualizarSituacaoDto } from '../dto/atualizar.situacao.dto';
import { ROTA } from 'src/commons/constants/url.sistema';
import { ObrasPdfService } from '../services/obras.pdf.service';
import { Response } from 'express';



@UseGuards(JwtAccessGuard)
@Controller(ROTA.OBRA.BASE + '/screening')
export class ObrasTriagemController {
    constructor(
        private readonly service: ObrasTriagemService,
        private readonly pdfService: ObrasPdfService,
    ) { }

    private organizacaoId(req: requestWithUser): bigint {
        const id = req.user?.perfil?.organizacao?.id;

        if (id == null) {
            throw new ForbiddenException(
                'Usuário não pertence a uma organização.',
            );
        }

        return BigInt(id);
    }

    @Post('pdf-zip')
    async zip(
        @Body() dto: ConteudosObrasDto,
        @Req() req: requestWithUser,
        @Res() res: Response,
    ) {
        await this.pdfService.enviarZip(dto.submissaoIds, this.organizacaoId(req), res);
    }
    @Get(':submissaoId/pdf')
    async pdf(
        @Param('submissaoId', ParseIntPipe) submissaoId: number,
        @Req() req: requestWithUser,
        @Res() res: Response,
    ) {
        const { nome, buffer } = await this.pdfService.gerarPdf(
            submissaoId,
            this.organizacaoId(req),
        );

        res.set({
            'Content-Type': 'application/pdf',
            'Content-Length': String(buffer.length),
            'Content-Disposition': `attachment; filename="${nome}"`,
        });
        res.end(buffer);
    }

    // GET /works/screening?filters={"concursoId":3,"situacao":"PENDENTE"}&page=1&pageSize=10
    @Get()
    listar(@Query() query: ListarObrasTriagemDto, @Req() req: requestWithUser) {
        return this.service.listar(query, this.organizacaoId(req));
    }

    // GET /works/screening/summary?concursoId=3
    @Get('summary')
    resumo(@Query() query: ResumoTriagemDto, @Req() req: requestWithUser) {
        return this.service.resumo(query.concursoId, this.organizacaoId(req));
    }

    // POST /works/screening/contents  { "submissaoIds": [1,2,3] }
    @Post('contents')
    conteudos(@Body() dto: ConteudosObrasDto, @Req() req: requestWithUser) {
        return this.service.conteudos(dto.submissaoIds, this.organizacaoId(req));
    }

    // POST /works/screening/contests/3/finish
    @Post('contests/:concursoId/finish')
    concluir(
        @Param('concursoId', ParseIntPipe) concursoId: number,
        @Req() req: requestWithUser,
    ) {
        return this.service.concluir(concursoId, this.organizacaoId(req));
    }

    // GET /works/screening/10/content
    @Get(':submissaoId/content')
    conteudo(
        @Param('submissaoId', ParseIntPipe) submissaoId: number,
        @Req() req: requestWithUser,
    ) {
        return this.service.conteudo(submissaoId, this.organizacaoId(req));
    }

    // PATCH /works/screening/10  { "situacao": "APROVADA" }
    @Patch(':submissaoId')
    atualizar(
        @Param('submissaoId', ParseIntPipe) submissaoId: number,
        @Body() dto: AtualizarSituacaoDto,
        @Req() req: requestWithUser,
    ) {
        return this.service.atualizarSituacao(
            submissaoId,
            dto,
            this.organizacaoId(req),
        );
    }
}