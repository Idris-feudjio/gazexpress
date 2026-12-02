export const AUTH_CONFIG = Symbol('AUTH_CONFIG');

export interface AuthConfig {
  /** Signe les jetons d'accès (JWT HS256). */
  secretAcces: string;
  /** Clé HMAC des secrets de session stockés en base. */
  cleSessions: string;
  /** Clé HMAC des codes OTP stockés en base. */
  cleOtp: string;
  dureeAccesSecondes: number;
  /** Une session inutilisée pendant cette durée expire ; chaque renouvellement la prolonge. */
  dureeSessionJours: number;
  otp: {
    dureeSecondes: number;
    delaiRenvoiSecondes: number;
    maxEnvoisParHeure: number;
    maxTentatives: number;
  };
}

const VALEUR_EXEMPLE = 'a-remplacer';

/**
 * Lit la configuration depuis l'environnement.
 * En production, un secret absent, trop court ou laissé à la valeur d'exemple empêche le démarrage.
 * Hors production, des secrets de développement sont utilisés à défaut.
 */
export function lireConfigAuth(env: NodeJS.ProcessEnv = process.env): AuthConfig {
  const production = env.NODE_ENV === 'production';
  const secret = (nom: string) => {
    const valeur = env[nom];
    if (valeur && valeur !== VALEUR_EXEMPLE && valeur.length >= 32) return valeur;
    if (production) throw new Error(`${nom} doit être défini (32 caractères au moins) en production`);
    return `dev-uniquement-${nom}-ne-pas-utiliser-en-production`;
  };

  return {
    secretAcces: secret('JWT_ACCESS_SECRET'),
    cleSessions: secret('JWT_REFRESH_SECRET'),
    cleOtp: secret('OTP_SECRET'),
    dureeAccesSecondes: 15 * 60,
    dureeSessionJours: 30,
    otp: {
      dureeSecondes: 5 * 60,
      delaiRenvoiSecondes: 60,
      maxEnvoisParHeure: 5,
      maxTentatives: 5,
    },
  };
}
