import type {
  Fcfa,
  FormatKg,
  ModePaiement,
  Operateur,
  StatutCommande,
  TypeOperation,
} from '@gazexpress/shared-types';


/** Objets vus par l'app client. Les mêmes formes seront renvoyées par la vraie API. */

export interface Utilisateur {
  id: string;
  prenom: string;
  telephone: string; // format +2376XXXXXXXX
}

export interface Adresse {
  id: string;
  libelle: string;
  rue: string;
  quartier: string;
  ville: string;
  repereVisuel: string;
  position: { lat: number; lng: number };
}

export interface OffreFormat {
  format: FormatKg;
  /** null = prix fixé par le dépôt, affiché « Sur demande ». */
  prixGaz: Fcfa | null;
  consigne: Fcfa | null;
  usage: string;
}

export interface Marque {
  id: string;
  nom: string;
  /** Résultat d'un require() d'image locale (ou null). */
  image: number | null;
  /** La photo n'est pas détourée : affichée dans un cadre. */
  imageEnCadre?: boolean;
  enStock: boolean;
  formats: OffreFormat[];
}

export interface LivreurResume {
  id: string;
  prenom: string;
  initiales: string;
  note: number;
  vehicule: string;
  libre: boolean;
  distanceKm: number;
}

export interface ChoixPaiement {
  mode: ModePaiement;
  operateur?: Operateur;
  numero?: string;
}

export interface NouvelleCommande {
  marqueId: string;
  format: FormatKg;
  typeOperation: TypeOperation;
  adresseId: string;
  paiement: ChoixPaiement;
  livreurPrioritaireId?: string;
  cleIdempotence: string;
}

export interface Commande {
  id: string;
  creeLe: string;
  marque: string;
  format: FormatKg;
  typeOperation: TypeOperation;
  statut: StatutCommande;
  prixGaz: Fcfa;
  fraisLivraison: Fcfa;
  consigne: Fcfa;
  total: Fcfa;
  paiement: ChoixPaiement;
  adresse: Adresse;
  livreur: LivreurResume | null;
  /** Minutes estimées avant l'arrivée, quand le livreur est en route. */
  etaMinutes: number | null;
  codeSecours: string;
  motifException?: string;
  note?: number;
}

export interface Notation {
  note: number;
  tags: string[];
  recommander: boolean;
}
