import { Module } from "@nestjs/common";
import { InscricaoControllerCreate } from "./controllers/inscricao.controller.create";
import { InscricaoServiceCreate } from "./services/inscricao.service.create";
import { InscricaoControllerSubmit } from "./controllers/inscricao.controller.submit";
import { InscricaoServiceSubmit } from "./services/inscricao.service.submit";
import { InscricaoControllerFindAll } from "./controllers/inscricao.controller.findall";
import { InscricaoServiceFindAll } from "./services/inscricao.service.findall";
import { InscricaoControllerFindOne } from "./controllers/inscricao.controller.findone";
import { InscricaoServiceFindOne } from "./services/inscricao.service.findone";
import { InscricaoControllerCancel } from "./controllers/inscricao.controller.cancel";
import { InscricaoServiceCancel } from "./services/inscricao.service.cancel";

const controllers = [
    InscricaoControllerCreate,
    InscricaoControllerSubmit,
    InscricaoControllerFindAll,
    InscricaoControllerFindOne,
    InscricaoControllerCancel,
]
const services = [
    InscricaoServiceCreate,
    InscricaoServiceSubmit,
    InscricaoServiceFindAll,
    InscricaoServiceFindOne,
    InscricaoServiceCancel,
]
@Module({
    controllers: [...controllers],
    providers: [...services]
})
export class InscricaoModule {}
