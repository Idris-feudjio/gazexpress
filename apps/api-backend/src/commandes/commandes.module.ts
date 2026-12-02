import { Module } from '@nestjs/common';
import { CommandesController } from './commandes.controller.js';
import { CommandesService } from './commandes.service.js';

@Module({
  controllers: [CommandesController],
  providers: [CommandesService],
})
export class CommandesModule {}
