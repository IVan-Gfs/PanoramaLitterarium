import { ClassConstructor, plainToInstance } from "class-transformer";

export class InscricaoMapper {

    static toDTO<T>(DtoClass: ClassConstructor<T>, data: any): T {
        return plainToInstance(DtoClass, data, {
            excludeExtraneousValues: true,
            enableImplicitConversion: true,
        });
    }

    static toDTOList<T>(DtoClass: ClassConstructor<T>, data: any[]): T[] {
        return plainToInstance(DtoClass, data, {
            excludeExtraneousValues: true,
            enableImplicitConversion: true,
        });
    }
}
