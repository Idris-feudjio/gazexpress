import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module.js';
import { DbModule } from './db/db.module.js';
import { SanteController } from './sante/sante.controller.js';
import { CommandesModule } from './commandes/commandes.module.js';

@Module({
  imports: [DbModule, AuthModule, CommandesModule],
  controllers: [SanteController],
})
export class AppModule {}
