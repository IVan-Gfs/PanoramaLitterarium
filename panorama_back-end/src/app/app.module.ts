import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'node:path';
import { AuthModule } from 'src/auth/auth.module';
import { CategoriaModule } from 'src/categoria/categoria.module';
import { StorageModule } from 'src/commons/storage/storage.module';

import { ConcursoModule } from 'src/concursos/concursos.module';
import { CriterioModule } from 'src/criterios/criterio.module';
import { InscricaoModule } from 'src/inscricao/inscricao.module';
import { ObrasModule } from 'src/obras/obras.module';
import { EmailModule } from 'src/mail/email.modules';
import { PerfilModule } from 'src/perfil/perfil.module';
import { PrismaModule } from 'src/prisma/prisma.module';
import { UsuarioModule } from 'src/usuario/usuario.module';
import { DashboardModule } from 'src/dashboard/dashboard.module';



@Module({
  imports: [
      ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..','..', '..', 'uploads'),
      serveRoot: '/uploads'
  }),
    ConfigModule.forRoot({
       isGlobal: true,
       envFilePath: '.development.env',
    }),
    PrismaModule,
    EmailModule,
    AuthModule,
    UsuarioModule,
    PerfilModule,
    DashboardModule,
    ConcursoModule,
    CategoriaModule,
    CriterioModule,
    StorageModule,
    InscricaoModule,
    ObrasModule,

  ],
})
export class AppModule {}