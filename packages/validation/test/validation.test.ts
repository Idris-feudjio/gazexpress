import { describe, expect, it } from 'vitest';
import { creerCommandeSchema, demandeOtpSchema, telephoneCameroun, verificationOtpSchema } from '../src/index.js';

describe('téléphone camerounais', () => {
  it('normalise les formats courants', () => {
    expect(telephoneCameroun.parse('690 12 34 12')).toBe('+237690123412');
    expect(telephoneCameroun.parse('+237 677 45 08 45')).toBe('+237677450845');
    expect(telephoneCameroun.parse('00237690123412')).toBe('+237690123412');
  });

  it('refuse un numéro invalide', () => {
    expect(telephoneCameroun.safeParse('590123412').success).toBe(false);
    expect(telephoneCameroun.safeParse('69012341').success).toBe(false);
  });
});

describe('création de commande', () => {
  const base = {
    adresseId: '7f6b8c1e-3a2d-4c5b-9e8f-1a2b3c4d5e6f',
    marque: 'Tradex',
    format: 12.5,
    typeOperation: 'ECHANGE',
    cleIdempotence: '0b1c2d3e-4f50-4a61-8b72-93a4b5c6d7e8',
  };

  it('accepte un paiement en espèces sans numéro', () => {
    expect(creerCommandeSchema.safeParse({ ...base, modePaiement: 'ESPECES' }).success).toBe(true);
  });

  it('exige opérateur et numéro pour Mobile Money', () => {
    const r = creerCommandeSchema.safeParse({ ...base, modePaiement: 'MOBILE_MONEY' });
    expect(r.success).toBe(false);
    const ok = creerCommandeSchema.safeParse({
      ...base,
      modePaiement: 'MOBILE_MONEY',
      operateur: 'MTN_MOMO',
      numeroPaiement: '677 45 08 45',
    });
    expect(ok.success).toBe(true);
  });

  it('refuse un format inexistant', () => {
    expect(creerCommandeSchema.safeParse({ ...base, format: 10, modePaiement: 'ESPECES' }).success).toBe(false);
  });
});

describe('authentification OTP', () => {
  it('normalise le numéro et le code', () => {
    expect(verificationOtpSchema.parse({ telephone: '690 12 34 12', espace: 'CLIENT', code: '123 456' })).toEqual({
      telephone: '+237690123412',
      espace: 'CLIENT',
      code: '123456',
    });
  });

  it('refuse un code mal formé ou un espace inconnu', () => {
    expect(verificationOtpSchema.safeParse({ telephone: '690123412', espace: 'CLIENT', code: '12345' }).success).toBe(false);
    expect(verificationOtpSchema.safeParse({ telephone: '690123412', espace: 'CLIENT', code: '12a456' }).success).toBe(false);
    expect(demandeOtpSchema.safeParse({ telephone: '690123412', espace: 'LIVREUR' }).success).toBe(false);
  });
});
