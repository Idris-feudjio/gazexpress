import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { and, desc, eq, gt, isNull, sql } from 'drizzle-orm';
import type { Role } from '@gazexpress/shared-types';
import type { DemandeOtp, VerificationOtp } from '@gazexpress/validation';
import { DB, type Db } from '../db/db.module.js';
import { otpRequests, sessions, users } from '../db/schema.js';
import { AUTH_CONFIG, type AuthConfig } from './auth.config.js';
import {
  MESSAGES_REFUS,
  genererCodeOtp,
  genererSecret,
  hacher,
  hachesEgaux,
  lireJetonRenouvellement,
  verifierEspace,
  type RefusEspace,
  type VerdictEspace,
} from './regles.js';
import { SMS, type EnvoiSms } from './sms.js';

/** Contenu du jeton d'accès. */
export interface JetonAcces {
  sub: string;
  role: Role;
  sid: string;
}

export interface Connexion {
  jetonAcces: string;
  jetonRenouvellement: string;
  expireDansSecondes: number;
  utilisateur: { id: string; telephone: string; role: Role; nom: string | null };
}

type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

const trop = (corps: object) => new HttpException(corps, HttpStatus.TOO_MANY_REQUESTS);
const interdit = (refus: RefusEspace) => new ForbiddenException({ code: refus, message: MESSAGES_REFUS[refus] });
const sessionInvalide = () =>
  new UnauthorizedException({ code: 'SESSION_INVALIDE', message: 'Session expirée, reconnectez-vous' });

@Injectable()
export class AuthService {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
    @Inject(SMS) private readonly sms: EnvoiSms,
    @Inject(JwtService) private readonly jwt: JwtService,
  ) {}

  /** Envoie un code par SMS, dans la limite d'un envoi par minute et de 5 par heure et par numéro. */
  async demanderCode({ telephone, espace }: DemandeOtp) {
    const { otp } = this.config;
    const [compte] = await this.db.select().from(users).where(eq(users.telephone, telephone));
    this.exigerAdmis(verifierEspace(espace, compte));

    const code = genererCodeOtp();
    const id = await this.db.transaction(async (tx) => {
      // Sérialise les demandes d'un même numéro pour que la limite tienne sous concurrence.
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${telephone}))`);
      const recents = await tx
        .select({ creeLe: otpRequests.creeLe })
        .from(otpRequests)
        .where(and(eq(otpRequests.telephone, telephone), gt(otpRequests.creeLe, sql`now() - interval '1 hour'`)))
        .orderBy(desc(otpRequests.creeLe));

      const maintenant = Date.now();
      const dernier = recents[0]?.creeLe.getTime();
      if (dernier !== undefined && maintenant - dernier < otp.delaiRenvoiSecondes * 1000) {
        throw trop({
          code: 'OTP_TROP_FREQUENT',
          message: 'Patientez avant de demander un nouveau code',
          reessayerDansSecondes: Math.ceil((dernier + otp.delaiRenvoiSecondes * 1000 - maintenant) / 1000),
        });
      }
      if (recents.length >= otp.maxEnvoisParHeure) {
        const plusAncien = recents[recents.length - 1]!.creeLe.getTime();
        throw trop({
          code: 'OTP_QUOTA_ATTEINT',
          message: 'Trop de codes demandés pour ce numéro. Réessayez plus tard',
          reessayerDansSecondes: Math.ceil((plusAncien + 3_600_000 - maintenant) / 1000),
        });
      }

      const [ligne] = await tx
        .insert(otpRequests)
        .values({
          telephone,
          codeHash: hacher(this.config.cleOtp, code),
          expireLe: sql`now() + make_interval(secs => ${otp.dureeSecondes})`,
        })
        .returning({ id: otpRequests.id });
      return ligne!.id;
    });

    try {
      await this.sms.envoyer(
        telephone,
        `GazExpress : votre code est ${code}. Il expire dans ${otp.dureeSecondes / 60} minutes. Ne le communiquez à personne.`,
      );
    } catch {
      // Un SMS non parti ne doit pas compter dans les limites.
      await this.db.delete(otpRequests).where(eq(otpRequests.id, id));
      throw new ServiceUnavailableException({ code: 'SMS_INDISPONIBLE', message: "Le SMS n'a pas pu être envoyé. Réessayez" });
    }

    return { expireDansSecondes: otp.dureeSecondes, renvoiPossibleDansSecondes: otp.delaiRenvoiSecondes };
  }

  /** Vérifie le code, crée le compte au besoin et ouvre une session. */
  async verifierCode({ telephone, espace, code }: VerificationOtp): Promise<Connexion> {
    const { maxTentatives } = this.config.otp;

    // Les refus sont renvoyés hors de la transaction : le compteur d'essais doit être enregistré.
    const issue = await this.db.transaction(async (tx) => {
      const [otp] = await tx
        .select()
        .from(otpRequests)
        .where(eq(otpRequests.telephone, telephone))
        .orderBy(desc(otpRequests.creeLe))
        .limit(1)
        .for('update');

      if (!otp || otp.consommeLe || otp.expireLe.getTime() <= Date.now()) return { type: 'refus' as const, refus: 'OTP_EXPIRE' as const, essaisRestants: 0 };
      if (otp.tentatives >= maxTentatives) return { type: 'refus' as const, refus: 'OTP_TROP_D_ESSAIS' as const, essaisRestants: 0 };

      if (!hachesEgaux(otp.codeHash, hacher(this.config.cleOtp, code))) {
        await tx.update(otpRequests).set({ tentatives: otp.tentatives + 1 }).where(eq(otpRequests.id, otp.id));
        return { type: 'refus' as const, refus: 'OTP_INCORRECT' as const, essaisRestants: maxTentatives - otp.tentatives - 1 };
      }

      await tx.update(otpRequests).set({ consommeLe: new Date() }).where(eq(otpRequests.id, otp.id));

      let [compte] = await tx.select().from(users).where(eq(users.telephone, telephone));
      const verdict = verifierEspace(espace, compte);
      if (!verdict.ok) return { type: 'interdit' as const, verdict };
      if (!compte) {
        await tx.insert(users).values({ telephone, role: verdict.roleACreer! }).onConflictDoNothing();
        [compte] = await tx.select().from(users).where(eq(users.telephone, telephone));
        // Créé entre-temps avec un autre rôle par une connexion concurrente.
        const reverification = verifierEspace(espace, compte);
        if (!reverification.ok) return { type: 'interdit' as const, verdict: reverification };
      }

      const jetonRenouvellement = await this.ouvrirSession(tx, compte!.id);
      return { type: 'ok' as const, compte: compte!, jetonRenouvellement };
    });

    switch (issue.type) {
      case 'ok':
        return this.connexion(issue.compte, issue.jetonRenouvellement);
      case 'interdit':
        throw interdit(issue.verdict.refus);
      case 'refus':
        if (issue.refus === 'OTP_EXPIRE') {
          throw new BadRequestException({ code: 'OTP_EXPIRE', message: 'Code expiré ou déjà utilisé. Demandez-en un nouveau' });
        }
        if (issue.essaisRestants <= 0) {
          throw trop({ code: 'OTP_TROP_D_ESSAIS', message: "Trop d'essais. Demandez un nouveau code" });
        }
        throw new BadRequestException({ code: 'OTP_INCORRECT', message: 'Code incorrect', essaisRestants: issue.essaisRestants });
    }
  }

  /**
   * Échange un jeton de renouvellement contre une nouvelle paire de jetons.
   * Le secret change à chaque fois : présenter un ancien secret signale un vol, et la session est révoquée.
   */
  async renouveler(jeton: string): Promise<Connexion> {
    const lu = lireJetonRenouvellement(jeton);
    if (!lu) throw sessionInvalide();

    const issue = await this.db.transaction(async (tx) => {
      const [ligne] = await tx
        .select({ session: sessions, compte: users })
        .from(sessions)
        .innerJoin(users, eq(users.id, sessions.userId))
        .where(eq(sessions.id, lu.sessionId))
        .for('update', { of: sessions });

      if (!ligne || ligne.session.revoqueLe || ligne.session.expireLe.getTime() <= Date.now()) return null;
      if (!hachesEgaux(ligne.session.secretHash, hacher(this.config.cleSessions, lu.secret)) || !ligne.compte.actif) {
        await tx.update(sessions).set({ revoqueLe: new Date() }).where(eq(sessions.id, ligne.session.id));
        return null;
      }

      const secret = genererSecret();
      await tx
        .update(sessions)
        .set({
          secretHash: hacher(this.config.cleSessions, secret),
          utiliseLe: new Date(),
          expireLe: this.finDeSession(),
        })
        .where(eq(sessions.id, ligne.session.id));
      return { compte: ligne.compte, jetonRenouvellement: `${ligne.session.id}.${secret}` };
    });

    if (!issue) throw sessionInvalide();
    return this.connexion(issue.compte, issue.jetonRenouvellement);
  }

  async deconnecter(sessionId: string) {
    await this.db
      .update(sessions)
      .set({ revoqueLe: new Date() })
      .where(and(eq(sessions.id, sessionId), isNull(sessions.revoqueLe)));
  }

  async verifierJetonAcces(jeton: string): Promise<JetonAcces> {
    return this.jwt.verifyAsync<JetonAcces>(jeton, { secret: this.config.secretAcces, algorithms: ['HS256'] });
  }

  private exigerAdmis(verdict: VerdictEspace) {
    if (!verdict.ok) throw interdit(verdict.refus);
  }

  private finDeSession() {
    return new Date(Date.now() + this.config.dureeSessionJours * 86_400_000);
  }

  private async ouvrirSession(tx: Tx, userId: string) {
    const secret = genererSecret();
    const [session] = await tx
      .insert(sessions)
      .values({ userId, secretHash: hacher(this.config.cleSessions, secret), expireLe: this.finDeSession() })
      .returning({ id: sessions.id });
    return `${session!.id}.${secret}`;
  }

  private async connexion(
    compte: typeof users.$inferSelect,
    jetonRenouvellement: string,
  ): Promise<Connexion> {
    const sessionId = jetonRenouvellement.slice(0, jetonRenouvellement.indexOf('.'));
    const contenu: JetonAcces = { sub: compte.id, role: compte.role, sid: sessionId };
    const jetonAcces = await this.jwt.signAsync(contenu, {
      secret: this.config.secretAcces,
      algorithm: 'HS256',
      expiresIn: this.config.dureeAccesSecondes,
    });
    return {
      jetonAcces,
      jetonRenouvellement,
      expireDansSecondes: this.config.dureeAccesSecondes,
      utilisateur: { id: compte.id, telephone: compte.telephone, role: compte.role, nom: compte.nom },
    };
  }
}
