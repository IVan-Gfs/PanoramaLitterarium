# Integração da Visão Geral — Panorama Litterarium

## Endpoint
`GET /panorama-litterarium/api/v1/dashboard/visao-geral`

O controller está em `@Controller("dashboard")`. O prefixo `/panorama-litterarium/api/v1` deve continuar sendo aplicado pela configuração global já existente no projeto (`setGlobalPrefix` ou equivalente).

## Requisitos/assunções
1. O projeto já possui `PrismaService` em `../prisma/prisma.service.ts` e `PrismaModule` em `../prisma/prisma.module.ts`, com `PrismaService` exportado pelo módulo.
2. A autenticação utiliza Passport JWT e o payload disponibiliza o identificador do usuário em `sub`, `usuarioId` ou `id`.
3. O endpoint deriva a organização pelo relacionamento `Perfil.usuarioId -> Perfil.organizacao`. Não aceite `organizacaoId` enviado pelo navegador para evitar que um usuário consulte dados de outra organização.
4. O `AppModule` deve importar `DashboardModule`.
5. O projeto deve ter `@nestjs/passport`, `passport-jwt` e os tipos do Express instalados, como normalmente ocorre em aplicações Nest autenticadas.

## Importar no AppModule
```ts
import { DashboardModule } from "./dashboard/dashboard.module";

@Module({
  imports: [
    // demais módulos
    DashboardModule,
  ],
})
export class AppModule {}
```

## Ajustes que talvez sejam necessários no seu projeto
- Se seu PrismaModule estiver em outro caminho, ajuste o import do `dashboard.module.ts` e do `dashboard.service.ts`.
- Se o payload JWT usar outro campo, ajuste a leitura de `usuarioId` no controller.
- Se a aplicação não usa `AuthGuard("jwt")`, substitua pelo guard JWT já utilizado no projeto.
- O hook usa `axios` diretamente e pressupõe que a autenticação já seja aplicada por cookie (`withCredentials`) ou por interceptor global. Se você usa token Bearer armazenado em outro serviço, mantenha seu interceptor ou troque a configuração da chamada.
- O endpoint pressupõe que a organização esteja vinculada ao perfil do usuário autenticado.

## Regras aplicadas
- Concursos ativos: `Concurso.status = PUBLICADO`.
- Obras recebidas: total de registros `Submissao` vinculados a concursos publicados da organização.
- Triagem: submissões `PENDENTE` vinculadas a concursos publicados da organização.
- Concursos em andamento: até 3 concursos publicados, ordenados por `dataFinalizacao`.
- Próximos prazos: até 3 `dataFinalizacao` futuras de concursos publicados.

A modelagem enviada contém `prazoInscricao` e `dataFinalizacao`, mas não contém campos específicos para datas de início/fim da triagem ou divulgação dos resultados. Por isso, o calendário da Visão Geral exibe apenas prazos de finalização nesta primeira versão.
