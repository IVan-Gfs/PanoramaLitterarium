import { Controller, Get, HttpStatus, Req, UseGuards } from "@nestjs/common";
import { ROTA } from "src/commons/constants/url.sistema";
import JwtAccessGuard from "src/auth/config/guard/jwt.access.guard";
import requestWithUser from "src/auth/config/requestWithUser.interface";
import { MensagemSistema } from "src/commons/mensagem/mensagem.sistema";
import { Result } from "src/commons/mensagem/mensagem";
import { InscricaoServiceFindAll } from "../services/inscricao.service.findall";
import { INSCRICAO } from "../constants/inscricao.constants";
import { obterParticipanteId } from "../inscricao.rules";
import { ParticipanteInscricaoResponseDTO } from "../dto/response/inscricao.response.dto";

@Controller(ROTA.CONCURSO.BASE)
export class InscricaoControllerFindAll {

    constructor(private readonly inscricaoServiceFindAll: InscricaoServiceFindAll) {}

    @UseGuards(JwtAccessGuard)
    @Get(INSCRICAO.ROTAS.LISTAR_MINHAS)
    async findAll(@Req() res: requestWithUser): Promise<Result<ParticipanteInscricaoResponseDTO[]>> {

        const participanteId = obterParticipanteId(res.user);

        const response = await this.inscricaoServiceFindAll.findAllByParticipante(participanteId);

        return MensagemSistema.showMensagem(
            HttpStatus.OK,
            'Inscrições listadas com sucesso',
            response,
            res.path,
            null
        );
    }
}
