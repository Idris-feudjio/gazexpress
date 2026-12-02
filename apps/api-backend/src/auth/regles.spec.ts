import { hacher, hachesEgaux, genererCodeOtp, lireJetonRenouvellement, verifierEspace } from './regles.js';
import { lireConfigAuth } from './auth.config.js';
import { creerEnvoiSms, SmsConsole } from './sms.js';

describe('verifierEspace', () => {
  it("crée un CLIENT depuis l'app client et un LIVREUR depuis l'app partenaire", () => {
    expect(verifierEspace('CLIENT')).toEqual({ ok: true, roleACreer: 'CLIENT' });
    expect(verifierEspace('PARTENAIRE')).toEqual({ ok: true, roleACreer: 'LIVREUR' });
  });

  it('admet les comptes existants du bon type', () => {
    expect(verifierEspace('CLIENT', { role: 'CLIENT', actif: true })).toEqual({ ok: true });
    expect(verifierEspace('PARTENAIRE', { role: 'LIVREUR', actif: true })).toEqual({ ok: true });
    expect(verifierEspace('PARTENAIRE', { role: 'GERANT_DEPOT', actif: true })).toEqual({ ok: true });
    expect(verifierEspace('ADMIN', { role: 'ADMIN', actif: true })).toEqual({ ok: true });
  });

  it("refuse un numéro déjà pris par un autre type de compte (un numéro = un rôle)", () => {
    expect(verifierEspace('CLIENT', { role: 'LIVREUR', actif: true })).toEqual({ ok: false, refus: 'AUTRE_TYPE_DE_COMPTE' });
    expect(verifierEspace('PARTENAIRE', { role: 'CLIENT', actif: true })).toEqual({ ok: false, refus: 'AUTRE_TYPE_DE_COMPTE' });
  });

  it('refuse un compte désactivé', () => {
    expect(verifierEspace('CLIENT', { role: 'CLIENT', actif: false })).toEqual({ ok: false, refus: 'COMPTE_DESACTIVE' });
  });

  it("ne crée jamais d'admin et ne révèle rien dans l'espace admin", () => {
    expect(verifierEspace('ADMIN')).toEqual({ ok: false, refus: 'COMPTE_INCONNU' });
    expect(verifierEspace('ADMIN', { role: 'CLIENT', actif: true })).toEqual({ ok: false, refus: 'COMPTE_INCONNU' });
    expect(verifierEspace('ADMIN', { role: 'ADMIN', actif: false })).toEqual({ ok: false, refus: 'COMPTE_INCONNU' });
  });
});

describe('codes et hachés', () => {
  it('génère des codes de 6 chiffres', () => {
    for (let i = 0; i < 200; i++) expect(genererCodeOtp()).toMatch(/^\d{6}$/);
  });

  it('compare les hachés', () => {
    const h = hacher('cle', '123456');
    expect(hachesEgaux(h, hacher('cle', '123456'))).toBe(true);
    expect(hachesEgaux(h, hacher('cle', '123457'))).toBe(false);
    expect(hachesEgaux(h, hacher('autre-cle', '123456'))).toBe(false);
  });

  it('lit un jeton de renouvellement', () => {
    const id = '0b1c2d3e-4f50-4a61-8b72-93a4b5c6d7e8';
    expect(lireJetonRenouvellement(`${id}.abc.def`)).toEqual({ sessionId: id, secret: 'abc.def' });
    expect(lireJetonRenouvellement('pas-un-jeton')).toBeNull();
    expect(lireJetonRenouvellement('123.abc')).toBeNull();
    expect(lireJetonRenouvellement(`${id}.`)).toBeNull();
  });
});

describe('configuration', () => {
  it('utilise des secrets de développement hors production', () => {
    expect(lireConfigAuth({}).secretAcces).toContain('dev-uniquement');
    expect(creerEnvoiSms({})).toBeInstanceOf(SmsConsole);
  });

  it('refuse de démarrer en production sans vrais secrets ni fournisseur SMS', () => {
    expect(() => lireConfigAuth({ NODE_ENV: 'production' })).toThrow(/JWT_ACCESS_SECRET/);
    expect(() => lireConfigAuth({ NODE_ENV: 'production', JWT_ACCESS_SECRET: 'a-remplacer' })).toThrow();
    const long = 'x'.repeat(32);
    expect(() =>
      lireConfigAuth({ NODE_ENV: 'production', JWT_ACCESS_SECRET: long, JWT_REFRESH_SECRET: long, OTP_SECRET: long }),
    ).not.toThrow();
    expect(() => creerEnvoiSms({ NODE_ENV: 'production' })).toThrow(/SMS_PROVIDER/);
  });
});
