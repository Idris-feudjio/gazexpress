import { Body, Controller, Get, HttpCode, Inject, NotFoundException, Post } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { demandeOtpSchema, rafraichissementSchema, verificationOtpSchema } from '@gazexpress/validation';
import { valider } from '../commun/valider.js';
import { DB, type Db } from '../db/db.module.js';
import { users } from '../db/schema.js';
import { AuthService } from './auth.service.js';
import { Publique, Utilisateur, type UtilisateurConnecte } from './decorateurs.js';

@Controller('auth')
export class AuthController {
  constructor(
    @Inject(AuthService) private readonly auth: AuthService,
    @Inject(DB) private readonly db: Db,
  ) {}

  /** Étape 1 : envoie un code par SMS. */
  @Publique()
  @Post('otp/demande')
  @HttpCode(202)
  demander(@Body() corps: unknown) {
    return this.auth.demanderCode(valider(demandeOtpSchema, corps));
  }

  /** Étape 2 : vérifie le code et renvoie les jetons. Crée le compte à la première connexion. */
  @Publique()
  @Post('otp/verification')
  @HttpCode(200)
  verifier(@Body() corps: unknown) {
    return this.auth.verifierCode(valider(verificationOtpSchema, corps));
  }

  /** Nouvelle paire de jetons. L'ancien jeton de renouvellement ne vaut plus rien ensuite. */
  @Publique()
  @Post('renouvellement')
  @HttpCode(200)
  renouveler(@Body() corps: unknown) {
    return this.auth.renouveler(valider(rafraichissementSchema, corps).jetonRenouvellement);
  }

  @Post('deconnexion')
  @HttpCode(204)
  async deconnecter(@Utilisateur() utilisateur: UtilisateurConnecte) {
    await this.auth.deconnecter(utilisateur.sessionId);
  }

  @Get('moi')
  async moi(@Utilisateur() utilisateur: UtilisateurConnecte) {
    const [compte] = await this.db
      .select({ id: users.id, telephone: users.telephone, role: users.role, nom: users.nom })
      .from(users)
      .where(eq(users.id, utilisateur.id));
    if (!compte) throw new NotFoundException('Compte introuvable');
    return compte;
  }
}
