import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { EspaceApp, Role } from '@gazexpress/shared-types';

export type RefusEspace = 'COMPTE_INCONNU' | 'AUTRE_TYPE_DE_COMPTE' | 'COMPTE_DESACTIVE';

export type VerdictEspace =
  | { ok: true; roleACreer?: Role }
  | { ok: false; refus: RefusEspace };

/**
 * Qui peut se connecter depuis quelle application. Un numéro = un compte = un rôle.
 * - CLIENT : un numéro inconnu devient un compte CLIENT.
 * - PARTENAIRE : un numéro inconnu devient un compte LIVREUR ; les gérants sont créés par un admin.
 * - ADMIN : seuls les comptes ADMIN existants ; tout refus y est rendu comme COMPTE_INCONNU
 *   pour ne pas révéler quels numéros sont inscrits.
 */
export function verifierEspace(espace: EspaceApp, compte?: { role: Role; actif: boolean }): VerdictEspace {
  if (espace === EspaceApp.ADMIN) {
    return compte?.role === Role.ADMIN && compte.actif ? { ok: true } : { ok: false, refus: 'COMPTE_INCONNU' };
  }

  const admis: Role[] = espace === EspaceApp.CLIENT ? [Role.CLIENT] : [Role.LIVREUR, Role.GERANT_DEPOT];
  if (!compte) return { ok: true, roleACreer: espace === EspaceApp.CLIENT ? Role.CLIENT : Role.LIVREUR };
  if (!admis.includes(compte.role)) return { ok: false, refus: 'AUTRE_TYPE_DE_COMPTE' };
  if (!compte.actif) return { ok: false, refus: 'COMPTE_DESACTIVE' };
  return { ok: true };
}

export const MESSAGES_REFUS: Record<RefusEspace, string> = {
  COMPTE_INCONNU: 'Aucun compte autorisé pour ce numéro',
  AUTRE_TYPE_DE_COMPTE: "Ce numéro est déjà utilisé par un compte d'un autre type",
  COMPTE_DESACTIVE: 'Ce compte est désactivé. Contactez le support GazExpress',
};

/** Code à 6 chiffres, tiré par un générateur cryptographique. */
export function genererCodeOtp(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, '0');
}

export function genererSecret(): string {
  return randomBytes(32).toString('base64url');
}

export function hacher(cle: string, valeur: string): string {
  return createHmac('sha256', cle).update(valeur).digest('hex');
}

/** Comparaison en temps constant de deux hachés hexadécimaux. */
export function hachesEgaux(a: string, b: string): boolean {
  const ba = Buffer.from(a, 'hex');
  const bb = Buffer.from(b, 'hex');
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Jeton de renouvellement : `<id de session>.<secret>`. */
export function lireJetonRenouvellement(jeton: string): { sessionId: string; secret: string } | null {
  const point = jeton.indexOf('.');
  if (point < 0) return null;
  const sessionId = jeton.slice(0, point);
  const secret = jeton.slice(point + 1);
  return UUID.test(sessionId) && secret.length > 0 ? { sessionId, secret } : null;
}
