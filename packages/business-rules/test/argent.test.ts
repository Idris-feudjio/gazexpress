import { describe, expect, it } from 'vitest';
import { TypeOperation } from '@gazexpress/shared-types';
import {
  TARIFS_DEFAUT,
  fraisAnnulation,
  repartirFraisLivraison,
  totalCommande,
  verifierEngagement,
} from '../src/argent.js';

describe('montants', () => {
  it('calcule le total d’un échange 12,5 kg : 6 500 + 1 000 = 7 500', () => {
    expect(
      totalCommande({ prixGaz: 6_500, fraisLivraison: 1_000, consigne: 17_660, type: TypeOperation.ECHANGE }),
    ).toBe(7_500);
  });

  it('ajoute la consigne pour une première bouteille', () => {
    expect(
      totalCommande({ prixGaz: 6_500, fraisLivraison: 1_000, consigne: 17_660, type: TypeOperation.CONSIGNE }),
    ).toBe(25_160);
  });

  it('refuse les montants à virgule', () => {
    expect(() =>
      totalCommande({ prixGaz: 6_500.5, fraisLivraison: 1_000, consigne: 0, type: TypeOperation.ECHANGE }),
    ).toThrow(RangeError);
  });

  it('répartit les frais de livraison sans perdre un franc', () => {
    expect(repartirFraisLivraison(1_000)).toEqual({ livreur: 750, plateforme: 250 });
    const { livreur, plateforme } = repartirFraisLivraison(1_005, 25);
    expect(livreur + plateforme).toBe(1_005);
  });

  it('retient 30 % des frais de livraison en cas d’annulation après attribution', () => {
    expect(fraisAnnulation(TARIFS_DEFAUT.fraisLivraison)).toBe(300);
  });
});

describe('plafond de caution', () => {
  const base = { fondsDisponible: 25_000, coursesActives: 0, valeurBouteille: 24_160, especesAReverser: 0 };

  it('accepte une course couverte par la caution', () => {
    expect(verifierEngagement(base)).toEqual({ ok: true });
  });

  it('refuse une deuxième course simultanée', () => {
    expect(verifierEngagement({ ...base, coursesActives: 1 })).toEqual({ ok: false, refus: 'COURSE_DEJA_ACTIVE' });
  });

  it('refuse si la valeur en jeu dépasse la caution', () => {
    expect(verifierEngagement({ ...base, fondsDisponible: 12_500 })).toEqual({
      ok: false,
      refus: 'CAUTION_INSUFFISANTE',
    });
  });
});
