import {
  Acteur,
  STATUTS_FINAUX,
  StatutCommande,
  type Acteur as ActeurT,
  type StatutCommande as Statut,
} from '@gazexpress/shared-types';

/**
 * Table des transitions autorisées de la machine à états d'une commande.
 * Source : PRD v1.1 (machine à états corrigée) et docs/machine-a-etats.md.
 * Le serveur refuse toute transition absente de cette table.
 */
export interface Transition {
  de: Statut;
  vers: Statut;
  acteurs: readonly ActeurT[];
  /** Un motif écrit est obligatoire (exceptions, annulations, arbitrages). */
  motifObligatoire: boolean;
  description: string;
}

const S = StatutCommande;
const A = Acteur;

export const TRANSITIONS: readonly Transition[] = [
  // 1 · EN_ATTENTE_ATTRIBUTION
  { de: S.EN_ATTENTE_ATTRIBUTION, vers: S.ASSIGNEE_LIVREUR, acteurs: [A.LIVREUR], motifObligatoire: false, description: 'Un livreur accepte la course' },
  { de: S.EN_ATTENTE_ATTRIBUTION, vers: S.ANNULEE, acteurs: [A.CLIENT, A.SYSTEME], motifObligatoire: true, description: 'Annulation par le client ou aucun livreur trouvé à temps' },

  // 2 · ASSIGNEE_LIVREUR
  { de: S.ASSIGNEE_LIVREUR, vers: S.EN_COURS_RETRAIT_DEPOT, acteurs: [A.LIVREUR, A.SYSTEME], motifObligatoire: false, description: 'Le livreur entre dans la zone GPS du dépôt' },
  { de: S.ASSIGNEE_LIVREUR, vers: S.EN_ATTENTE_ATTRIBUTION, acteurs: [A.LIVREUR, A.SYSTEME], motifObligatoire: true, description: 'Désistement du livreur ou retard au dépôt : réattribution' },
  { de: S.ASSIGNEE_LIVREUR, vers: S.ANNULEE, acteurs: [A.CLIENT], motifObligatoire: true, description: 'Annulation par le client (frais de déplacement)' },

  // 3 · EN_COURS_RETRAIT_DEPOT
  { de: S.EN_COURS_RETRAIT_DEPOT, vers: S.EN_ROUTE_CLIENT, acteurs: [A.GERANT_DEPOT], motifObligatoire: false, description: 'Le gérant confirme la remise de la bouteille pleine' },
  { de: S.EN_COURS_RETRAIT_DEPOT, vers: S.ASSIGNEE_LIVREUR, acteurs: [A.SYSTEME], motifObligatoire: true, description: 'Rupture : redirection vers un autre dépôt de la zone' },
  { de: S.EN_COURS_RETRAIT_DEPOT, vers: S.EN_ATTENTE_ATTRIBUTION, acteurs: [A.LIVREUR, A.SYSTEME], motifObligatoire: true, description: 'Désistement du livreur : réattribution' },
  { de: S.EN_COURS_RETRAIT_DEPOT, vers: S.ANNULEE, acteurs: [A.CLIENT, A.GERANT_DEPOT], motifObligatoire: true, description: 'Annulation client, ou rupture sans autre dépôt disponible' },

  // 4 · EN_ROUTE_CLIENT
  { de: S.EN_ROUTE_CLIENT, vers: S.ARRIVE_DESTINATION, acteurs: [A.LIVREUR, A.SYSTEME], motifObligatoire: false, description: 'Le livreur arrive au point GPS du client' },
  { de: S.EN_ROUTE_CLIENT, vers: S.ECHEC_LIVRAISON, acteurs: [A.LIVREUR], motifObligatoire: true, description: 'Incident en route (panne, accident)' },

  // 5 · ARRIVE_DESTINATION
  { de: S.ARRIVE_DESTINATION, vers: S.LIVREE_EN_ATTENTE_RETOUR, acteurs: [A.CLIENT, A.LIVREUR], motifObligatoire: false, description: 'Validation par QR (client) ou code de secours (saisi par le livreur)' },
  { de: S.ARRIVE_DESTINATION, vers: S.ECHEC_LIVRAISON, acteurs: [A.LIVREUR, A.CLIENT], motifObligatoire: true, description: 'Client absent, bouteille refusée, ou vide non conforme et consigne refusée' },

  // 6 · LIVREE_EN_ATTENTE_RETOUR
  { de: S.LIVREE_EN_ATTENTE_RETOUR, vers: S.CLOTUREE_RECONCILIEE, acteurs: [A.GERANT_DEPOT, A.SYSTEME], motifObligatoire: false, description: 'Vide reçu et caisse soldée, ou clôture automatique (consigne payée en Mobile Money)' },
  { de: S.LIVREE_EN_ATTENTE_RETOUR, vers: S.LITIGE, acteurs: [A.GERANT_DEPOT, A.SYSTEME], motifObligatoire: true, description: 'Retour hors délai, écart de caisse ou vide refusé au dépôt' },

  // Exceptions
  { de: S.ECHEC_LIVRAISON, vers: S.CLOTUREE_SANS_VENTE, acteurs: [A.GERANT_DEPOT], motifObligatoire: false, description: 'Le gérant confirme le retour de la bouteille pleine' },
  { de: S.ECHEC_LIVRAISON, vers: S.LITIGE, acteurs: [A.SYSTEME], motifObligatoire: true, description: 'Bouteille pleine non rapportée dans le délai' },
  { de: S.LITIGE, vers: S.CLOTUREE_RECONCILIEE, acteurs: [A.ADMIN], motifObligatoire: true, description: 'Litige tranché en faveur du livreur' },
  { de: S.LITIGE, vers: S.CLOTUREE_AVEC_SAISIE, acteurs: [A.ADMIN], motifObligatoire: true, description: 'Litige tranché contre le livreur : saisie de la caution' },
];

export function estFinal(statut: Statut): boolean {
  return STATUTS_FINAUX.includes(statut);
}

export function transitionsDepuis(statut: Statut): readonly Transition[] {
  return TRANSITIONS.filter((t) => t.de === statut);
}

export function trouverTransition(de: Statut, vers: Statut): Transition | undefined {
  return TRANSITIONS.find((t) => t.de === de && t.vers === vers);
}

export type RefusTransition =
  | 'TRANSITION_INCONNUE'
  | 'ACTEUR_NON_AUTORISE'
  | 'MOTIF_OBLIGATOIRE'
  | 'STATUT_FINAL';

export type ResultatTransition =
  | { ok: true; transition: Transition }
  | { ok: false; refus: RefusTransition };

/** Vérifie qu'un acteur peut faire passer une commande de `de` à `vers`. */
export function verifierTransition(
  de: Statut,
  vers: Statut,
  acteur: ActeurT,
  motif?: string,
): ResultatTransition {
  if (estFinal(de)) return { ok: false, refus: 'STATUT_FINAL' };
  const transition = trouverTransition(de, vers);
  if (!transition) return { ok: false, refus: 'TRANSITION_INCONNUE' };
  if (!transition.acteurs.includes(acteur)) return { ok: false, refus: 'ACTEUR_NON_AUTORISE' };
  if (transition.motifObligatoire && !motif?.trim()) return { ok: false, refus: 'MOTIF_OBLIGATOIRE' };
  return { ok: true, transition };
}
