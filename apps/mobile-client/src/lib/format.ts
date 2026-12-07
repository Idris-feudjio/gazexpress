import { StatutCommande as S, type FormatKg, type StatutCommande } from '@gazexpress/shared-types';

/** 6500 → « 6 500 FCFA » (espace fine insécable, sans dépendre de l'Intl du téléphone). */
export function fcfa(montant: number, avecDevise = true): string {
  const texte = String(Math.round(montant)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return avecDevise ? `${texte} FCFA` : texte;
}

export const formatKg = (f: FormatKg) => `${String(f).replace('.', ',')} kg`;

/** +237690123412 → « 690 12 34 12 » */
export function telephoneLisible(e164: string): string {
  const n = e164.replace(/^\+237/, '');
  return n.replace(/^(\d{3})(\d{2})(\d{2})(\d{2})$/, '$1 $2 $3 $4');
}

/** Libellés client des statuts (vocabulaire de l'app, pas celui de la base). */
export const LIBELLE_STATUT: Record<StatutCommande, string> = {
  [S.EN_ATTENTE_ATTRIBUTION]: 'Recherche d’un livreur',
  [S.ASSIGNEE_LIVREUR]: 'Livreur en route vers le dépôt',
  [S.EN_COURS_RETRAIT_DEPOT]: 'Retrait au dépôt',
  [S.EN_ROUTE_CLIENT]: 'En route vers vous',
  [S.ARRIVE_DESTINATION]: 'Livreur devant chez vous',
  [S.LIVREE_EN_ATTENTE_RETOUR]: 'Livrée',
  [S.CLOTUREE_RECONCILIEE]: 'Livrée',
  [S.ANNULEE]: 'Annulée',
  [S.ECHEC_LIVRAISON]: 'Non livrée',
  [S.CLOTUREE_SANS_VENTE]: 'Non livrée',
  [S.LITIGE]: 'En vérification',
  [S.CLOTUREE_AVEC_SAISIE]: 'Livrée',
};

/** Position dans la barre de suivi à 5 étapes (Confirmée, Assignée, Récupérée, En route, Chez vous). */
export function etapeSuivi(statut: StatutCommande): number {
  switch (statut) {
    case S.EN_ATTENTE_ATTRIBUTION:
      return 0;
    case S.ASSIGNEE_LIVREUR:
      return 1;
    case S.EN_COURS_RETRAIT_DEPOT:
      return 2;
    case S.EN_ROUTE_CLIENT:
      return 3;
    default:
      return 4;
  }
}

export function dateCourte(iso: string): string {
  const d = new Date(iso);
  const mois = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  return `${d.getDate()} ${mois[d.getMonth()]}`;
}

export function nouvelleCle(): string {
  // UUID v4 suffisant pour l'idempotence côté client.
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}
