import {
  Controller,
  Get,
  Req,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { Request } from "express";
import { DashboardService } from "./dashboard.service";

type JwtRequest = Request & {
  user?: {
    sub?: string | number;
    id?: string | number;
    usuarioId?: string | number;
  };
};

@Controller("dashboard")
@UseGuards(AuthGuard("jwt"))
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get("visao-geral")
  async obterVisaoGeral(@Req() req: JwtRequest) {
    const usuarioId = req.user?.sub ?? req.user?.usuarioId ?? req.user?.id;

    if (!usuarioId) {
      throw new UnauthorizedException("Usuário não identificado no token.");
    }

    return this.dashboardService.obterVisaoGeral(String(usuarioId));
  }
}
