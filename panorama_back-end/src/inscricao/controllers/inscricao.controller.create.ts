import { Body, Controller, HttpCode, HttpStatus, Param, ParseIntPipe, Post, Req, UseGuards } from "@nestjs/common";
import { ROTA } from "src/commons/constants/url.sistema";
import JwtAccessGuard from "src/auth/config/guard/jwt.access.guard";
import requestWithUser from "src/auth/config/requestWithUser.interface";
import { MensagemSistema } from "src/commons/mensagem/mensagem.sistema";
import { Result } from "src/commons/mensagem/mensagem";
import { InscricaoServiceCreate } from "../services/inscricao.service.create";
import { InscricaoCreateDto } from "../dto/request/inscricao.create.dto";
import { InscricaoResponseDTO } from "../dto/response/inscricao.response.dto";
import { INSCRICAO } from "../constants/inscricao.constants";
import { obterParticipanteId } from "../inscricao.rules";

@Controller(ROTA.CONCURSO.BASE)
export class InscricaoControllerCreate {

    constructor(private readonly inscricaoServiceCreate: InscricaoServiceCreate) {}

    @HttpCode(HttpStatus.CREATED)
    @UseGuards(JwtAccessGuard)
    @Post(INSCRICAO.ROTAS.CRIAR)
    async create(
        @Param('concursoId', ParseIntPipe) concursoId: number,
        @Req() res: requestWithUser,
        @Body() inscricaoRequest: InscricaoCreateDto
    ): Promise<Result<InscricaoResponseDTO>> {

        const participanteId = obterParticipanteId(res.user);

        const response = await this.inscricaoServiceCreate.create(concursoId, participanteId, inscricaoRequest.telefoneContato);

        return MensagemSistema.showMensagem(
            HttpStatus.CREATED,
            'Inscrição realizada com sucesso!',
            response,
            res.path,
            null
        );
    }
}
