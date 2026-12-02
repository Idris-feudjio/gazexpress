import { Logger } from '@nestjs/common';

export const SMS = Symbol('SMS');

/** Envoi de SMS. Le fournisseur réel (Nexah, Avlyon, Firebase…) sera branché derrière cette interface. */
export interface EnvoiSms {
  envoyer(telephone: string, message: string): Promise<void>;
}

/** Développement uniquement : le SMS est écrit dans les logs au lieu d'être envoyé. */
export class SmsConsole implements EnvoiSms {
  private readonly logger = new Logger('SMS factice');

  async envoyer(telephone: string, message: string) {
    this.logger.warn(`${telephone} : ${message}`);
  }
}

export function creerEnvoiSms(env: NodeJS.ProcessEnv = process.env): EnvoiSms {
  const fournisseur = env.SMS_PROVIDER?.trim();
  if (!fournisseur) {
    if (env.NODE_ENV === 'production') throw new Error('SMS_PROVIDER doit être défini en production');
    return new SmsConsole();
  }
  throw new Error(`Fournisseur SMS non pris en charge : ${fournisseur}`);
}
