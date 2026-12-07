import { Module } from '@nestjs/common';
// Se o PrismaService já for @Global(), remova este import e o `imports`
import { PrismaModule } from '../prisma/prisma.module';
import { ObrasTriagemController } from './controllers/triagem.controller';
import { ObrasTriagemService } from './services/triagem.service';
import { ObrasPdfService } from './services/obras.pdf.service';

@Module({
  imports: [PrismaModule],
  controllers: [ObrasTriagemController],
  providers: [ObrasTriagemService, ObrasPdfService],
})
export class ObrasModule {}
