import { describe, expect, it } from 'vitest';
import { TypeCompte } from '@gazexpress/shared-types';
import {
  ecrituresClotureEspeces,
  ecrituresClotureMobileMoney,
  ecrituresPaiementMobileMoney,
  solde,
  soldes,
  verifierEcritures,
} from '../src/index.js';

const cloture = {
  commandeId: 'c1',
  livreurId: 'l1',
  depotId: 'd1',
  prixGaz: 6_500,
  fraisLivraison: 1_000,
  consigne: 0,
  commissionPct: 25,
};

describe('journal en partie double', () => {
  it('répartit un paiement Mobile Money de 7 500 FCFA à la clôture', () => {
    const journal = [...ecrituresPaiementMobileMoney('c1', 7_500), ...ecrituresClotureMobileMoney(cloture)];
    expect(solde({ type: TypeCompte.DEPOT, proprietaireId: 'd1' }, journal)).toBe(6_500);
    expect(solde({ type: TypeCompte.LIVREUR, proprietaireId: 'l1' }, journal)).toBe(750);
    expect(solde({ type: TypeCompte.PLATEFORME }, journal)).toBe(250);
    expect(solde({ type: TypeCompte.ATTENTE_PAIEMENTS }, journal)).toBe(0);
  });

  it('garde la somme de tous les soldes à zéro', () => {
    const journal = [...ecrituresPaiementMobileMoney('c1', 7_500), ...ecrituresClotureMobileMoney(cloture)];
    const total = [...soldes(journal).values()].reduce((a, b) => a + b, 0);
    expect(total).toBe(0);
  });

  it('prélève la commission sur le portefeuille du livreur pour une course en espèces', () => {
    const journal = ecrituresClotureEspeces(cloture);
    expect(solde({ type: TypeCompte.LIVREUR, proprietaireId: 'l1' }, journal)).toBe(-250);
    expect(solde({ type: TypeCompte.PLATEFORME }, journal)).toBe(250);
  });

  it('refuse les montants nuls, négatifs ou à virgule', () => {
    const base = { transactionId: 't', de: { type: TypeCompte.EXTERNE }, vers: { type: TypeCompte.PLATEFORME }, motif: 'x' };
    expect(() => verifierEcritures([{ ...base, montant: 0 }])).toThrow();
    expect(() => verifierEcritures([{ ...base, montant: -5 }])).toThrow();
    expect(() => verifierEcritures([{ ...base, montant: 10.5 }])).toThrow();
  });
});
