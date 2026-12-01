import { BadRequestException, ForbiddenException } from "@nestjs/common";
import { StatusConcurso } from "@prisma/client";
import requestWithUser from "src/auth/config/requestWithUser.interface";

export function obterParticipanteId(user: requestWithUser['user']): bigint {
    const participanteId = user.perfil?.participante?.id;

    if (!participanteId) {
        throw new ForbiddenException('Apenas participantes podem realizar esta ação');
    }

    return participanteId;
}

export function validarConcursoAberto(concurso: { status: StatusConcurso | null; prazoInscricao: Date | null }) {
    if (concurso.status !== StatusConcurso.PUBLICADO) {
        throw new BadRequestException('Este concurso não está recebendo inscrições');
    }

    if (concurso.prazoInscricao && concurso.prazoInscricao < new Date()) {
        throw new BadRequestException('O prazo de inscrição deste concurso foi encerrado');
    }
}
