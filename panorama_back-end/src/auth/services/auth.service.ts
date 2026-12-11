import { HttpException, HttpStatus, Injectable } from "@nestjs/common";
import { Usuario } from "@prisma/client";
import { PrismaService } from "src/prisma/prisma.service";
import * as bcrypt from 'bcrypt';
import { JsonWebTokenService, UserToken } from "./jwt.service";
import { UsuarioService } from "src/usuario/services/usuario.service";
import { confirmationTemplate } from "src/mail/template/confirmation-model";
import { ConfigService } from "@nestjs/config/dist/config.service";


@Injectable()
export class AuthService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly jsonWeTokenService: JsonWebTokenService,
        private readonly configService: ConfigService,
    ) { }

    async getJwtToken(usuario: Usuario) {
        const userToken: UserToken = {
            id: Number(usuario.id),
            email: usuario.email

        }
        const { accessToken } = await this.jsonWeTokenService.createAccessToken(userToken);

        const usuarioRole = await this.prisma.usuarioRole.findFirst({
            where: { usuarioId: usuario.id },
            include: { role: true },
        });

        const perfil = await this.prisma.perfil.findFirst({
            where: { usuarioId: usuario.id },
            include: { 
                participante: true,
                organizacao: true,
                jurado: true,
            }
        })
        return {
            accessToken,
            user: {
                email: usuario.email,
                role: usuarioRole?.role.role === 'ORGANIZACAO'
                    ? 'ORGANIZADOR'
                    : usuarioRole?.role.role,
                perfil: { ...perfil },
            },
        };
    }

    async getAuthenticated(email: string, pass: string): Promise<Usuario> {
        const usuario = await this.findByEmail(email)

        if (!usuario) {
            throw new HttpException('Usuário não cadastrado', HttpStatus.NOT_FOUND)
        }

        if (!usuario.statusValidacao) {
            throw new HttpException('Email ainda não validado', HttpStatus.UNAUTHORIZED)
        }

        await this.verifyPassword(pass, usuario.senha)
        return usuario;
    }

    async createVerificationToken(usuario: Usuario) {
        const userToken: UserToken = {
            id: Number(usuario.id),
            email: usuario.email
        }
        const { verificationToken } = await this.jsonWeTokenService.createVerificationToken(userToken);
        return verificationToken;
    }

    async confirmEmail(token: string) {
        const payload = await this.jsonWeTokenService.verifyToken(token, 'verification') as UserToken;

        if (!payload?.id) {
            throw new HttpException('Token de confirmação inválido', HttpStatus.BAD_REQUEST)
        }

        const userId = Number(payload.id);
        const usuario = await this.prisma.usuario.findUnique({ where: { id: userId } });

        if (!usuario) {
            throw new HttpException('Usuário não encontrado', HttpStatus.NOT_FOUND)
        }

        if (usuario.statusValidacao) {
            return { message: 'Email já validado' };
        }

        await this.prisma.usuario.update({
            where: { id: userId },
            data: { statusValidacao: true },
        })

        const frontendUrl = this.configService.getOrThrow<string>("FRONTEND_URL");
        const loginUrl = `${frontendUrl}/user/login`;

        return confirmationTemplate(
            'E-mail confirmado!',
            'Seu cadastro no Panorama Litterarium foi confirmado com sucesso. Agora você já pode acessar sua conta e participar das oportunidades literárias.',
            loginUrl
        );
    }

    async findByEmail(email: string): Promise<Usuario | null> {
        return await this.prisma.usuario.findUnique({
            where: {
                email: email,
            }
        })
    }

    async verifyPassword(senha: string, hashedSenha: string): Promise<boolean> {

        const isSenhaMatching = await bcrypt.compare(senha, hashedSenha);

        if (!isSenhaMatching) {
            throw new HttpException('Credenciais inválidas', HttpStatus.UNAUTHORIZED);
        }
        return true;
    }

}