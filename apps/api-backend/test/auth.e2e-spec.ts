import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { eq, inArray, sql } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { SMS, type EnvoiSms } from '../src/auth/sms.js';
import { DB, type Db } from '../src/db/db.module.js';
import { otpRequests, sessions, users } from '../src/db/schema.js';

/**
 * Parcours complet contre la vraie base (docker compose up -d, migrations appliquées).
 * Les SMS sont capturés au lieu d'être envoyés.
 */
class SmsCapture implements EnvoiSms {
  readonly codes = new Map<string, string>();
  async envoyer(telephone: string, message: string) {
    this.codes.set(telephone, /\b(\d{6})\b/.exec(message)![1]!);
  }
}

describe('Authentification OTP (e2e)', () => {
  let app: INestApplication<App>;
  let db: Db;
  const sms = new SmsCapture();
  const numeros: string[] = [];

  /** Numéro de test unique, au format normalisé. */
  const nouveauNumero = () => {
    const n = `+2376${Math.floor(Math.random() * 1e8).toString().padStart(8, '0')}`;
    numeros.push(n);
    return n;
  };
  const http = () => request(app.getHttpServer());
  const demander = (telephone: string, espace = 'CLIENT') => http().post('/auth/otp/demande').send({ telephone, espace });
  const verifier = (telephone: string, code: string, espace = 'CLIENT') =>
    http().post('/auth/otp/verification').send({ telephone, espace, code });
  /** Rend le prochain envoi possible sans attendre la minute de délai. */
  const vieillirCodes = (telephone: string) =>
    db
      .update(otpRequests)
      .set({ creeLe: sql`cree_le - interval '2 minutes'` })
      .where(eq(otpRequests.telephone, telephone));

  async function connecter(espace = 'CLIENT') {
    const telephone = nouveauNumero();
    await demander(telephone, espace).expect(202);
    const reponse = await verifier(telephone, sms.codes.get(telephone)!, espace).expect(200);
    return { telephone, ...reponse.body };
  }

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(SMS)
      .useValue(sms)
      .compile();
    app = module.createNestApplication();
    await app.init();
    db = app.get(DB);
  });

  afterAll(async () => {
    const comptes = await db.select({ id: users.id }).from(users).where(inArray(users.telephone, numeros));
    if (comptes.length) await db.delete(sessions).where(inArray(sessions.userId, comptes.map((c) => c.id)));
    await db.delete(otpRequests).where(inArray(otpRequests.telephone, numeros));
    await db.delete(users).where(inArray(users.telephone, numeros));
    await app.close();
  });

  it('connecte un nouveau client et crée son compte', async () => {
    const telephone = nouveauNumero();
    const demande = await demander(telephone.replace('+237', '')).expect(202);
    expect(demande.body).toEqual({ expireDansSecondes: 300, renvoiPossibleDansSecondes: 60 });

    const code = sms.codes.get(telephone)!;
    const faux = code === '000000' ? '111111' : '000000';
    const erreur = await verifier(telephone, faux).expect(400);
    expect(erreur.body).toMatchObject({ code: 'OTP_INCORRECT', essaisRestants: 4 });

    const connexion = await verifier(telephone, code).expect(200);
    expect(connexion.body).toMatchObject({ expireDansSecondes: 900, utilisateur: { telephone, role: 'CLIENT' } });

    const moi = await http().get('/auth/moi').set('Authorization', `Bearer ${connexion.body.jetonAcces}`).expect(200);
    expect(moi.body).toMatchObject({ telephone, role: 'CLIENT' });

    // Un code ne sert qu'une fois.
    await verifier(telephone, code).expect(400);
  });

  it("crée un livreur depuis l'app partenaire", async () => {
    const { utilisateur } = await connecter('PARTENAIRE');
    expect(utilisateur.role).toBe('LIVREUR');
  });

  it('limite les envois à un par minute puis cinq par heure', async () => {
    const telephone = nouveauNumero();
    await demander(telephone).expect(202);
    const tropTot = await demander(telephone).expect(429);
    expect(tropTot.body).toMatchObject({ code: 'OTP_TROP_FREQUENT' });
    expect(tropTot.body.reessayerDansSecondes).toBeGreaterThan(0);

    for (let i = 0; i < 4; i++) {
      await vieillirCodes(telephone);
      await demander(telephone).expect(202);
    }
    await vieillirCodes(telephone);
    const quota = await demander(telephone).expect(429);
    expect(quota.body).toMatchObject({ code: 'OTP_QUOTA_ATTEINT' });
  });

  it('bloque le code après cinq erreurs, même si le bon code arrive ensuite', async () => {
    const telephone = nouveauNumero();
    await demander(telephone).expect(202);
    const code = sms.codes.get(telephone)!;
    const faux = code === '000000' ? '111111' : '000000';
    for (let restants = 4; restants >= 1; restants--) {
      expect((await verifier(telephone, faux).expect(400)).body.essaisRestants).toBe(restants);
    }
    expect((await verifier(telephone, faux).expect(429)).body.code).toBe('OTP_TROP_D_ESSAIS');
    expect((await verifier(telephone, code).expect(429)).body.code).toBe('OTP_TROP_D_ESSAIS');
  });

  it('refuse un code expiré', async () => {
    const telephone = nouveauNumero();
    await demander(telephone).expect(202);
    await db.update(otpRequests).set({ expireLe: sql`now() - interval '1 second'` }).where(eq(otpRequests.telephone, telephone));
    expect((await verifier(telephone, sms.codes.get(telephone)!).expect(400)).body.code).toBe('OTP_EXPIRE');
  });

  it('un numéro = un seul type de compte', async () => {
    const { telephone } = await connecter('CLIENT');
    expect((await demander(telephone, 'PARTENAIRE').expect(403)).body.code).toBe('AUTRE_TYPE_DE_COMPTE');
  });

  it("n'ouvre l'espace admin qu'aux admins existants, sans rien révéler", async () => {
    expect((await demander(nouveauNumero(), 'ADMIN').expect(403)).body.code).toBe('COMPTE_INCONNU');
    const { telephone } = await connecter('CLIENT');
    expect((await demander(telephone, 'ADMIN').expect(403)).body.code).toBe('COMPTE_INCONNU');
  });

  it('refuse un compte désactivé', async () => {
    const { telephone } = await connecter('CLIENT');
    await db.update(users).set({ actif: false }).where(eq(users.telephone, telephone));
    await vieillirCodes(telephone);
    expect((await demander(telephone).expect(403)).body.code).toBe('COMPTE_DESACTIVE');
  });

  it("renouvelle les jetons et révoque la session si un ancien jeton est réutilisé", async () => {
    const { jetonRenouvellement } = await connecter();
    const renouvele = await http().post('/auth/renouvellement').send({ jetonRenouvellement }).expect(200);
    expect(renouvele.body.jetonRenouvellement).not.toBe(jetonRenouvellement);

    // L'ancien jeton revient : vol présumé, toute la session tombe.
    expect((await http().post('/auth/renouvellement').send({ jetonRenouvellement }).expect(401)).body.code).toBe(
      'SESSION_INVALIDE',
    );
    await http().post('/auth/renouvellement').send({ jetonRenouvellement: renouvele.body.jetonRenouvellement }).expect(401);
  });

  it('déconnecte : le jeton de renouvellement ne sert plus', async () => {
    const { jetonAcces, jetonRenouvellement } = await connecter();
    await http().post('/auth/deconnexion').set('Authorization', `Bearer ${jetonAcces}`).expect(204);
    await http().post('/auth/renouvellement').send({ jetonRenouvellement }).expect(401);
  });

  it('protège les routes par défaut et laisse /sante publique', async () => {
    await http().get('/sante').expect(200);
    expect((await http().get('/commandes/transitions/ANNULEE').expect(401)).body.code).toBe('NON_CONNECTE');
    await http().get('/auth/moi').set('Authorization', 'Bearer pas.un.jeton').expect(401);
    await http().post('/auth/renouvellement').send({ jetonRenouvellement: 'nimporte-quoi' }).expect(401);
  });

  it("prend l'acteur des transitions dans le jeton", async () => {
    const { jetonAcces } = await connecter('CLIENT');
    const inconnue = '0b1c2d3e-4f50-4a61-8b72-93a4b5c6d7e8';
    const reponse = await http()
      .post(`/commandes/${inconnue}/transitions`)
      .set('Authorization', `Bearer ${jetonAcces}`)
      .send({ vers: 'ANNULEE', motif: 'test', cleIdempotence: '1b1c2d3e-4f50-4a61-8b72-93a4b5c6d7e8' })
      .expect(404);
    expect(reponse.body.message).toBe('Commande introuvable');
  });
});
