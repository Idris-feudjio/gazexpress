import { TypeOperation, type Fcfa, type TypeOperation as TypeOp } from '@gazexpress/shared-types';

/**
 * Valeurs de départ. Les tarifs réels sont paramétrés par zone et par dépôt
 * dans l'admin ; ces constantes ne servent que de défauts et pour les tests.
 */
export const TARIFS_DEFAUT = {
  /** Prix homologué de la bouteille de 12,5 kg. */
  prixGaz12_5Kg: 6_500,
  /** Prix relevé fin 2025 pour la bouteille de 6 kg. */
  prixGaz6Kg: 3_500,
  /** Tarif courant de la consigne 12,5 kg. */
  consigne12_5Kg: 17_660,
  /** Exemple, à confirmer. */
  fraisLivraison: 1_000,
  /** Part plateforme sur les frais de livraison (exemple, à confirmer). */
  commissionPct: 25,
  /** Part des frais de livraison retenue si le client annule après attribution. */
  fraisAnnulationPct: 30,
  /** Caution standard d'un livreur. */
  fondsSecuriteStandard: 25_000,
} as const;

function verifierEntier(nom: string, valeur: number): void {
  if (!Number.isInteger(valeur) || valeur < 0) {
    throw new RangeError(`${nom} doit être un entier positif en FCFA (reçu : ${valeur})`);
  }
}

export interface MontantsCommande {
  prixGaz: Fcfa;
  fraisLivraison: Fcfa;
  consigne: Fcfa;
  type: TypeOp;
}

/** Total payé par le client : gaz + livraison (+ consigne si première bouteille). */
export function totalCommande(m: MontantsCommande): Fcfa {
  verifierEntier('prixGaz', m.prixGaz);
  verifierEntier('fraisLivraison', m.fraisLivraison);
  verifierEntier('consigne', m.consigne);
  return m.prixGaz + m.fraisLivraison + (m.type === TypeOperation.CONSIGNE ? m.consigne : 0);
}

/** Partage des frais de livraison. La plateforme est arrondie, le livreur reçoit le reste. */
export function repartirFraisLivraison(
  fraisLivraison: Fcfa,
  commissionPct: number = TARIFS_DEFAUT.commissionPct,
): { livreur: Fcfa; plateforme: Fcfa } {
  verifierEntier('fraisLivraison', fraisLivraison);
  if (commissionPct < 0 || commissionPct > 100) throw new RangeError('commissionPct hors de [0, 100]');
  const plateforme = Math.round((fraisLivraison * commissionPct) / 100);
  return { livreur: fraisLivraison - plateforme, plateforme };
}

/** Frais retenus au client qui annule après qu'un livreur a accepté la course. */
export function fraisAnnulation(
  fraisLivraison: Fcfa,
  pct: number = TARIFS_DEFAUT.fraisAnnulationPct,
): Fcfa {
  verifierEntier('fraisLivraison', fraisLivraison);
  return Math.round((fraisLivraison * pct) / 100);
}

export interface EngagementLivreur {
  fondsDisponible: Fcfa;
  coursesActives: number;
  /** Valeur de la bouteille qu'il va transporter (gaz + bouteille). */
  valeurBouteille: Fcfa;
  /** Espèces qu'il devra reverser au dépôt pour cette course. */
  especesAReverser: Fcfa;
}

export type RefusEngagement = 'COURSE_DEJA_ACTIVE' | 'CAUTION_INSUFFISANTE';

/**
 * Plafond dynamique d'engagement (PRD §2.2) :
 * une seule course active, et valeur en jeu ≤ fonds de sécurité disponible.
 */
export function verifierEngagement(e: EngagementLivreur):
  | { ok: true }
  | { ok: false; refus: RefusEngagement } {
  if (e.coursesActives > 0) return { ok: false, refus: 'COURSE_DEJA_ACTIVE' };
  if (e.valeurBouteille + e.especesAReverser > e.fondsDisponible) {
    return { ok: false, refus: 'CAUTION_INSUFFISANTE' };
  }
  return { ok: true };
}
