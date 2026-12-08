import {
  Controller,
  Get,
  Req,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import { Request } from "express";
import { DashboardService } from "./dashboard.service";
import { ROTA } from "src/commons/constants/url.sistema";
import JwtAccessGuard from "src/auth/config/guard/jwt.access.guard";
import requestWithUser from "src/auth/config/requestWithUser.interface";

type JwtRequest = Request & {
  user?: {
    sub?: string | number;
    id?: string | number;
    usuarioId?: string | number;
  };
};

@Controller(ROTA.DASHBOARD.BASE)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @UseGuards(JwtAccessGuard)
  @Get("visao-geral")
  async obterVisaoGeral(@Req() res: requestWithUser,) {
    const organizacaoId = res.user.perfil?.organizacao?.id;

    if (!organizacaoId) {
      throw new UnauthorizedException("Organização não identificada no token.");
    }

    return this.dashboardService.obterVisaoGeral(String(organizacaoId));
  }
}
