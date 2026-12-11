import { Controller, HttpStatus, Param, ParseIntPipe, Patch, Req, UseGuards } from "@nestjs/common";
import { ROTA } from "src/commons/constants/url.sistema";
import JwtAccessGuard from "src/auth/config/guard/jwt.access.guard";
import requestWithUser from "src/auth/config/requestWithUser.interface";
import { MensagemSistema } from "src/commons/mensagem/mensagem.sistema";
import { Result } from "src/commons/mensagem/mensagem";
import { InscricaoServiceCancel } from "../services/inscricao.service.cancel";
import { INSCRICAO } from "../constants/inscricao.constants";
import { obterParticipanteId } from "../inscricao.rules";
import { ParticipanteInscricaoResponseDTO } from "../dto/response/inscricao.response.dto";

@Controller(ROTA.CONCURSO.BASE)
export class InscricaoControllerCancel {

    constructor(private readonly inscricaoServiceCancel: InscricaoServiceCancel) {}

    @UseGuards(JwtAccessGuard)
    @Patch(INSCRICAO.ROTAS.CANCELAR)
    async cancel(
        @Param('inscricaoId', ParseIntPipe) inscricaoId: number,
        @Req() res: requestWithUser
    ): Promise<Result<ParticipanteInscricaoResponseDTO>> {

        const participanteId = obterParticipanteId(res.user);

        const response = await this.inscricaoServiceCancel.cancel(inscricaoId, participanteId);

        return MensagemSistema.showMensagem(
            HttpStatus.OK,
            'Inscrição cancelada com sucesso',
            response,
            res.path,
            null
        );
    }
}
