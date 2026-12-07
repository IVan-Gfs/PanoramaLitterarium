import { Module } from "@nestjs/common";
import { CategoriaControllerFindAll } from "./controllers/categoria.controller.findAll";
import { categoriaServiceFindAll } from "./services/categoria.service.findAll";
import { categoriaConcursoControllerFindAll } from "./controllers/categoria.concurso.controller.findAll";
import { categoriaConcursoServiceFindAll } from "./services/categoria.concurso.service.findAll";

const controllers = [CategoriaControllerFindAll, categoriaConcursoControllerFindAll]
const services = [categoriaServiceFindAll, categoriaConcursoServiceFindAll]

@Module({
    controllers: [...controllers],
    providers: [...services]
    
})
export class CategoriaModule {}