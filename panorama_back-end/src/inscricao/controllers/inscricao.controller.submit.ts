import { Body, Controller, HttpCode, HttpStatus, Param, ParseIntPipe, Post, Req, UseGuards } from "@nestjs/common";
import { ROTA } from "src/commons/constants/url.sistema";
import JwtAccessGuard from "src/auth/config/guard/jwt.access.guard";
import requestWithUser from "src/auth/config/requestWithUser.interface";
import { MensagemSistema } from "src/commons/mensagem/mensagem.sistema";
import { Result } from "src/commons/mensagem/mensagem";
import { InscricaoServiceSubmit } from "../services/inscricao.service.submit";
import { SubmissaoCreateDto } from "../dto/request/submissao.create.dto";
import { INSCRICAO } from "../constants/inscricao.constants";
import { obterParticipanteId } from "../inscricao.rules";
import { SubmissaoInscricaoResponseDTO } from "../dto/response/inscricao.response.dto";

@Controller(ROTA.CONCURSO.BASE)
export class InscricaoControllerSubmit {

    constructor(private readonly inscricaoServiceSubmit: InscricaoServiceSubmit) {}

    @HttpCode(HttpStatus.CREATED)
    @UseGuards(JwtAccessGuard)
    @Post(INSCRICAO.ROTAS.SUBMETER)
    async submit(
        @Param('inscricaoId', ParseIntPipe) inscricaoId: number,
        @Req() res: requestWithUser,
        @Body() submissaoRequest: SubmissaoCreateDto
    ): Promise<Result<SubmissaoInscricaoResponseDTO>> {

        const participanteId = obterParticipanteId(res.user);

        const response = await this.inscricaoServiceSubmit.submit(inscricaoId, participanteId, submissaoRequest);

        return MensagemSistema.showMensagem(
            HttpStatus.CREATED,
            'Obra enviada com sucesso!',
            response,
            res.path,
            null
        );
    }
}
