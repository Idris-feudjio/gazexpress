import type {
  Adresse,
  Commande,
  LivreurResume,
  Marque,
  Notation,
  NouvelleCommande,
  Utilisateur,
} from './types';

/**
 * Contrat d'accès aux données de l'app client.
 * Aujourd'hui : implémentation fictive (mockApi). Demain : appels HTTP vers l'API NestJS.
 * Les écrans ne connaissent que cette interface.
 */
export interface GazExpressApi {
  demanderCode(telephone: string): Promise<void>;
  verifierCode(telephone: string, code: string): Promise<Utilisateur>;
  getProfil(): Promise<Utilisateur>;
  getAdresses(): Promise<Adresse[]>;
  getMarques(): Promise<Marque[]>;
  getMarque(id: string): Promise<Marque>;
  getLivreurFavori(adresseId: string): Promise<LivreurResume | null>;
  getDerniereCommande(): Promise<Commande | null>;
  getCommandes(): Promise<Commande[]>;
  getCommande(id: string): Promise<Commande>;
  creerCommande(nouvelle: NouvelleCommande): Promise<Commande>;
  validerReception(id: string): Promise<Commande>;
  refuserBouteille(id: string, motif: string): Promise<Commande>;
  noterCommande(id: string, notation: Notation): Promise<void>;
}

export class ErreurApi extends Error {
  constructor(
    message: string,
    readonly code: string,
  ) {
    super(message);
  }
}
