import { Controller, Get, HttpStatus, Param, ParseIntPipe, Req, UseGuards } from "@nestjs/common";
import { ROTA } from "src/commons/constants/url.sistema";
import JwtAccessGuard from "src/auth/config/guard/jwt.access.guard";
import requestWithUser from "src/auth/config/requestWithUser.interface";
import { MensagemSistema } from "src/commons/mensagem/mensagem.sistema";
import { Result } from "src/commons/mensagem/mensagem";
import { InscricaoServiceFindOne } from "../services/inscricao.service.findone";
import { INSCRICAO } from "../constants/inscricao.constants";
import { obterParticipanteId } from "../inscricao.rules";
import { ParticipanteInscricaoResponseDTO } from "../dto/response/inscricao.response.dto";

@Controller(ROTA.CONCURSO.BASE)
export class InscricaoControllerFindOne {

    constructor(private readonly inscricaoServiceFindOne: InscricaoServiceFindOne) {}

    @UseGuards(JwtAccessGuard)
    @Get(INSCRICAO.ROTAS.MINHA_NO_CONCURSO)
    async findByConcurso(
        @Param('concursoId', ParseIntPipe) concursoId: number,
        @Req() res: requestWithUser
    ): Promise<Result<ParticipanteInscricaoResponseDTO | null>> {

        const participanteId = obterParticipanteId(res.user);

        const response = await this.inscricaoServiceFindOne.findByConcurso(concursoId, participanteId);

        return MensagemSistema.showMensagem(
            HttpStatus.OK,
            response ? 'Inscrição encontrada' : 'Você ainda não está inscrito neste concurso',
            response,
            res.path,
            null
        );
    }
}
