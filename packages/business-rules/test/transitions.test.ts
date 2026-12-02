import { describe, expect, it } from 'vitest';
import { Acteur, StatutCommande as S, STATUTS_FINAUX } from '@gazexpress/shared-types';
import { TRANSITIONS, transitionsDepuis, verifierTransition } from '../src/transitions.js';

describe('machine à états de la commande', () => {
  it('compte 12 statuts', () => {
    expect(Object.keys(S)).toHaveLength(12);
  });

  it("n'a aucune transition au départ d'un statut final", () => {
    for (const statut of STATUTS_FINAUX) {
      expect(transitionsDepuis(statut)).toHaveLength(0);
    }
  });

  it('donne au moins une sortie à chaque statut non final', () => {
    for (const statut of Object.values(S)) {
      if (STATUTS_FINAUX.includes(statut)) continue;
      expect(transitionsDepuis(statut).length).toBeGreaterThan(0);
    }
  });

  it("n'a pas de doublon de transition", () => {
    const cles = TRANSITIONS.map((t) => `${t.de}->${t.vers}`);
    expect(new Set(cles).size).toBe(cles.length);
  });

  it('permet de parcourir le chemin nominal de bout en bout', () => {
    const chemin: [S, S, Acteur][] = [
      [S.EN_ATTENTE_ATTRIBUTION, S.ASSIGNEE_LIVREUR, Acteur.LIVREUR],
      [S.ASSIGNEE_LIVREUR, S.EN_COURS_RETRAIT_DEPOT, Acteur.SYSTEME],
      [S.EN_COURS_RETRAIT_DEPOT, S.EN_ROUTE_CLIENT, Acteur.GERANT_DEPOT],
      [S.EN_ROUTE_CLIENT, S.ARRIVE_DESTINATION, Acteur.LIVREUR],
      [S.ARRIVE_DESTINATION, S.LIVREE_EN_ATTENTE_RETOUR, Acteur.CLIENT],
      [S.LIVREE_EN_ATTENTE_RETOUR, S.CLOTUREE_RECONCILIEE, Acteur.GERANT_DEPOT],
    ];
    for (const [de, vers, acteur] of chemin) {
      expect(verifierTransition(de, vers, acteur).ok).toBe(true);
    }
  });

  it('interdit au livreur de remettre lui-même la bouteille pleine', () => {
    expect(verifierTransition(S.EN_COURS_RETRAIT_DEPOT, S.EN_ROUTE_CLIENT, Acteur.LIVREUR)).toEqual({
      ok: false,
      refus: 'ACTEUR_NON_AUTORISE',
    });
  });

  it("interdit d'annuler une fois la bouteille sortie du dépôt", () => {
    expect(verifierTransition(S.EN_ROUTE_CLIENT, S.ANNULEE, Acteur.CLIENT)).toEqual({
      ok: false,
      refus: 'TRANSITION_INCONNUE',
    });
  });

  it('exige un motif pour les exceptions', () => {
    expect(verifierTransition(S.ARRIVE_DESTINATION, S.ECHEC_LIVRAISON, Acteur.LIVREUR)).toEqual({
      ok: false,
      refus: 'MOTIF_OBLIGATOIRE',
    });
    expect(
      verifierTransition(S.ARRIVE_DESTINATION, S.ECHEC_LIVRAISON, Acteur.LIVREUR, 'Client absent').ok,
    ).toBe(true);
  });

  it('refuse toute transition depuis un statut final', () => {
    expect(verifierTransition(S.ANNULEE, S.EN_ATTENTE_ATTRIBUTION, Acteur.ADMIN, 'x')).toEqual({
      ok: false,
      refus: 'STATUT_FINAL',
    });
  });

  it("réserve l'arbitrage des litiges à l'admin", () => {
    expect(verifierTransition(S.LITIGE, S.CLOTUREE_AVEC_SAISIE, Acteur.GERANT_DEPOT, 'x').ok).toBe(false);
    expect(verifierTransition(S.LITIGE, S.CLOTUREE_AVEC_SAISIE, Acteur.ADMIN, 'Pleine perdue').ok).toBe(true);
  });
});
