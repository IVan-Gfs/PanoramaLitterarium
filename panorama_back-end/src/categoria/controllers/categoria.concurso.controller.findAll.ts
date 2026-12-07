import { Controller, Get, HttpStatus, Param, Req } from "@nestjs/common";
import { categoriaConcursoServiceFindAll } from "../services/categoria.concurso.service.findAll";
import { ROTA } from "src/commons/constants/url.sistema";
import { MensagemSistema } from "src/commons/mensagem/mensagem.sistema";
import { criarMensagemOperacao } from "src/commons/constants/constants.entity";
import { Request } from "express";

@Controller(ROTA.CATEGORIA.BASE+'/contests/')
export class categoriaConcursoControllerFindAll {
    constructor(private readonly categoriaConcursoServiceFindAll: categoriaConcursoServiceFindAll) {}

    @Get(':id')
    async findAll(
        @Param('id') idConcurso: number,
        @Req() res: Request
    ) {
         const response = await this.categoriaConcursoServiceFindAll.findAll(idConcurso);

         const MENSAGENS = criarMensagemOperacao("Categoria");
         const mensagem = response.length > 0 ?  MENSAGENS.LISTAR.SUCESSO : MENSAGENS.LISTAR.ERRO;
         
        return MensagemSistema.showMensagem(HttpStatus.OK, mensagem, response, res.path, null)
    }
}