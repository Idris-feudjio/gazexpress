import { createParamDecorator, SetMetadata, type ExecutionContext } from '@nestjs/common';
import type { Role } from '@gazexpress/shared-types';

export const CLE_PUBLIQUE = 'auth:publique';
export const CLE_ROLES = 'auth:roles';

/** La route est accessible sans jeton. Par défaut, toutes les routes exigent une connexion. */
export const Publique = () => SetMetadata(CLE_PUBLIQUE, true);

/** Restreint la route à ces rôles. Sans ce décorateur, tout utilisateur connecté passe. */
export const Roles = (...roles: Role[]) => SetMetadata(CLE_ROLES, roles);

export interface UtilisateurConnecte {
  id: string;
  role: Role;
  sessionId: string;
}

/** L'utilisateur lu dans le jeton d'accès par le garde. */
export const Utilisateur = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): UtilisateurConnecte => ctx.switchToHttp().getRequest().utilisateur,
);
