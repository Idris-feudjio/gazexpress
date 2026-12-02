import { Module } from '@nestjs/common';
import { DbModule } from './db/db.module.js';
import { SanteController } from './sante/sante.controller.js';
import { CommandesModule } from './commandes/commandes.module.js';

@Module({
  imports: [DbModule, CommandesModule],
  controllers: [SanteController],
})
export class AppModule {}
