import {
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Role } from '@gazexpress/shared-types';
import { AuthService } from './auth.service.js';
import { CLE_PUBLIQUE, CLE_ROLES, type UtilisateurConnecte } from './decorateurs.js';

/**
 * Garde global : exige un jeton d'accès valide sauf sur les routes @Publique(), puis applique @Roles().
 * Le jeton n'est pas confronté à la base : une session révoquée reste utilisable jusqu'à
 * l'expiration de son jeton d'accès (15 minutes au plus).
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(AuthService) private readonly auth: AuthService,
  ) {}

  async canActivate(ctx: ExecutionContext) {
    const cibles = [ctx.getHandler(), ctx.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(CLE_PUBLIQUE, cibles)) return true;

    const requete = ctx.switchToHttp().getRequest();
    const [schema, jeton] = (requete.headers.authorization ?? '').split(' ');
    if (schema !== 'Bearer' || !jeton) {
      throw new UnauthorizedException({ code: 'NON_CONNECTE', message: 'Connexion requise' });
    }

    let utilisateur: UtilisateurConnecte;
    try {
      const contenu = await this.auth.verifierJetonAcces(jeton);
      utilisateur = { id: contenu.sub, role: contenu.role, sessionId: contenu.sid };
    } catch {
      throw new UnauthorizedException({ code: 'JETON_INVALIDE', message: 'Jeton expiré ou invalide' });
    }
    requete.utilisateur = utilisateur;

    const roles = this.reflector.getAllAndOverride<Role[] | undefined>(CLE_ROLES, cibles);
    if (roles && !roles.includes(utilisateur.role)) {
      throw new ForbiddenException({ code: 'ROLE_INSUFFISANT', message: "Cette action n'est pas permise à votre compte" });
    }
    return true;
  }
}
