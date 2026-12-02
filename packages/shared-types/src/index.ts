/**
 * Types et énumérations partagés par l'API, l'admin et les apps mobiles.
 * Les énumérations sont des objets `as const` (et non des `enum` TypeScript)
 * pour rester compatibles avec tous les outils de compilation du monorepo.
 */

/** Montant en francs CFA. Toujours un entier. */
export type Fcfa = number;

// ---------------------------------------------------------------------------
// Commande : 12 statuts (7 nominaux + 5 d'exception)
// ---------------------------------------------------------------------------

export const StatutCommande = {
  EN_ATTENTE_ATTRIBUTION: 'EN_ATTENTE_ATTRIBUTION',
  ASSIGNEE_LIVREUR: 'ASSIGNEE_LIVREUR',
  EN_COURS_RETRAIT_DEPOT: 'EN_COURS_RETRAIT_DEPOT',
  EN_ROUTE_CLIENT: 'EN_ROUTE_CLIENT',
  ARRIVE_DESTINATION: 'ARRIVE_DESTINATION',
  LIVREE_EN_ATTENTE_RETOUR: 'LIVREE_EN_ATTENTE_RETOUR',
  CLOTUREE_RECONCILIEE: 'CLOTUREE_RECONCILIEE',
  ANNULEE: 'ANNULEE',
  ECHEC_LIVRAISON: 'ECHEC_LIVRAISON',
  CLOTUREE_SANS_VENTE: 'CLOTUREE_SANS_VENTE',
  LITIGE: 'LITIGE',
  CLOTUREE_AVEC_SAISIE: 'CLOTUREE_AVEC_SAISIE',
} as const;
export type StatutCommande = (typeof StatutCommande)[keyof typeof StatutCommande];

/** Ordre du parcours nominal (1 → 7). */
export const STATUTS_NOMINAUX: readonly StatutCommande[] = [
  StatutCommande.EN_ATTENTE_ATTRIBUTION,
  StatutCommande.ASSIGNEE_LIVREUR,
  StatutCommande.EN_COURS_RETRAIT_DEPOT,
  StatutCommande.EN_ROUTE_CLIENT,
  StatutCommande.ARRIVE_DESTINATION,
  StatutCommande.LIVREE_EN_ATTENTE_RETOUR,
  StatutCommande.CLOTUREE_RECONCILIEE,
];

export const STATUTS_EXCEPTION: readonly StatutCommande[] = [
  StatutCommande.ANNULEE,
  StatutCommande.ECHEC_LIVRAISON,
  StatutCommande.CLOTUREE_SANS_VENTE,
  StatutCommande.LITIGE,
  StatutCommande.CLOTUREE_AVEC_SAISIE,
];

/** Statuts terminaux : plus aucune transition possible. */
export const STATUTS_FINAUX: readonly StatutCommande[] = [
  StatutCommande.CLOTUREE_RECONCILIEE,
  StatutCommande.ANNULEE,
  StatutCommande.CLOTUREE_SANS_VENTE,
  StatutCommande.CLOTUREE_AVEC_SAISIE,
];

// ---------------------------------------------------------------------------
// Acteurs et rôles
// ---------------------------------------------------------------------------

export const Role = {
  CLIENT: 'CLIENT',
  LIVREUR: 'LIVREUR',
  GERANT_DEPOT: 'GERANT_DEPOT',
  ADMIN: 'ADMIN',
} as const;
export type Role = (typeof Role)[keyof typeof Role];

/**
 * Application depuis laquelle on se connecte. Elle fixe les rôles admis :
 * CLIENT → CLIENT (créé à la première connexion) ; PARTENAIRE → LIVREUR (créé) ou GERANT_DEPOT (existant) ;
 * ADMIN → ADMIN (existant).
 */
export const EspaceApp = {
  CLIENT: 'CLIENT',
  PARTENAIRE: 'PARTENAIRE',
  ADMIN: 'ADMIN',
} as const;
export type EspaceApp = (typeof EspaceApp)[keyof typeof EspaceApp];

/** Qui déclenche une transition : un rôle humain ou le système (tâches planifiées). */
export const Acteur = { ...Role, SYSTEME: 'SYSTEME' } as const;
export type Acteur = (typeof Acteur)[keyof typeof Acteur];

export const StatutLivreur = {
  LIBRE: 'LIBRE',
  OCCUPE: 'OCCUPE',
  HORS_LIGNE: 'HORS_LIGNE',
  BLOQUE: 'BLOQUE',
} as const;
export type StatutLivreur = (typeof StatutLivreur)[keyof typeof StatutLivreur];

export const StatutKyc = {
  EN_ATTENTE: 'EN_ATTENTE',
  VALIDE: 'VALIDE',
  REJETE: 'REJETE',
} as const;
export type StatutKyc = (typeof StatutKyc)[keyof typeof StatutKyc];

// ---------------------------------------------------------------------------
// Produit
// ---------------------------------------------------------------------------

export const FORMATS_KG = [6, 12.5, 35] as const;
export type FormatKg = (typeof FORMATS_KG)[number];

export const TypeOperation = {
  ECHANGE: 'ECHANGE',
  CONSIGNE: 'CONSIGNE',
} as const;
export type TypeOperation = (typeof TypeOperation)[keyof typeof TypeOperation];

// ---------------------------------------------------------------------------
// Paiements et retraits
// ---------------------------------------------------------------------------

export const ModePaiement = {
  MOBILE_MONEY: 'MOBILE_MONEY',
  ESPECES: 'ESPECES',
} as const;
export type ModePaiement = (typeof ModePaiement)[keyof typeof ModePaiement];

export const Operateur = {
  ORANGE_MONEY: 'ORANGE_MONEY',
  MTN_MOMO: 'MTN_MOMO',
} as const;
export type Operateur = (typeof Operateur)[keyof typeof Operateur];

export const StatutPaiement = {
  DEMANDE: 'DEMANDE',
  EN_ATTENTE_VALIDATION: 'EN_ATTENTE_VALIDATION',
  REUSSI: 'REUSSI',
  ECHOUE: 'ECHOUE',
  EXPIRE: 'EXPIRE',
  REMBOURSE: 'REMBOURSE',
} as const;
export type StatutPaiement = (typeof StatutPaiement)[keyof typeof StatutPaiement];

export const StatutRetrait = {
  DEMANDE: 'DEMANDE',
  VERIFICATION_TITULAIRE: 'VERIFICATION_TITULAIRE',
  EN_COURS: 'EN_COURS',
  REUSSI: 'REUSSI',
  ECHOUE: 'ECHOUE',
  REJETE: 'REJETE',
} as const;
export type StatutRetrait = (typeof StatutRetrait)[keyof typeof StatutRetrait];

/** Comptes du journal comptable en partie double. */
export const TypeCompte = {
  CLIENT: 'CLIENT',
  LIVREUR: 'LIVREUR',
  DEPOT: 'DEPOT',
  PLATEFORME: 'PLATEFORME',
  CAUTIONS: 'CAUTIONS',
  ATTENTE_PAIEMENTS: 'ATTENTE_PAIEMENTS',
  EXTERNE: 'EXTERNE',
} as const;
export type TypeCompte = (typeof TypeCompte)[keyof typeof TypeCompte];

// ---------------------------------------------------------------------------
// Objets métier (forme commune API ↔ apps)
// ---------------------------------------------------------------------------

export interface PointGps {
  lat: number;
  lng: number;
}

export interface CommandeResume {
  id: string;
  marque: string;
  format: FormatKg;
  typeInitial: TypeOperation;
  typeFinal: TypeOperation;
  statut: StatutCommande;
  prixGaz: Fcfa;
  fraisLivraison: Fcfa;
  montantConsigne: Fcfa;
  modePaiement: ModePaiement;
  livreurId: string | null;
  depotId: string;
}
