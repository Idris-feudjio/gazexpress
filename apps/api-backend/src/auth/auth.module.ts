import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { AUTH_CONFIG, lireConfigAuth } from './auth.config.js';
import { AuthController } from './auth.controller.js';
import { AuthGuard } from './auth.guard.js';
import { AuthService } from './auth.service.js';
import { SMS, creerEnvoiSms } from './sms.js';

@Module({
  imports: [JwtModule.register({})],
  controllers: [AuthController],
  providers: [
    { provide: AUTH_CONFIG, useFactory: () => lireConfigAuth() },
    { provide: SMS, useFactory: () => creerEnvoiSms() },
    AuthService,
    // Toutes les routes de l'API exigent une connexion, sauf celles marquées @Publique().
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
})
export class AuthModule {}
