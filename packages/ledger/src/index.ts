import { repartirFraisLivraison } from '@gazexpress/business-rules';
import { TypeCompte, type Fcfa, type TypeCompte as TypeCompteT } from '@gazexpress/shared-types';

/**
 * Journal comptable en partie double.
 * Une écriture déplace `montant` du compte `de` vers le compte `vers`.
 * Le solde d'un compte = ce qu'il a reçu − ce qu'il a envoyé.
 * Le compte EXTERNE représente le monde extérieur (opérateurs Mobile Money, espèces) :
 * la somme de tous les soldes, EXTERNE compris, vaut toujours 0.
 */

export interface RefCompte {
  type: TypeCompteT;
  /** Identifiant du propriétaire (client, livreur, dépôt) ; absent pour les comptes uniques. */
  proprietaireId?: string;
}

export interface Ecriture {
  transactionId: string;
  de: RefCompte;
  vers: RefCompte;
  montant: Fcfa;
  motif: string;
}

export function cleCompte(c: RefCompte): string {
  return c.proprietaireId ? `${c.type}:${c.proprietaireId}` : c.type;
}

export function verifierEcritures(ecritures: readonly Ecriture[]): void {
  for (const e of ecritures) {
    if (!Number.isInteger(e.montant) || e.montant <= 0) {
      throw new RangeError(`Montant invalide (${e.montant}) : entier strictement positif attendu`);
    }
    if (cleCompte(e.de) === cleCompte(e.vers)) {
      throw new Error(`Écriture d'un compte vers lui-même : ${cleCompte(e.de)}`);
    }
  }
}

export function solde(compte: RefCompte, ecritures: readonly Ecriture[]): Fcfa {
  const cle = cleCompte(compte);
  let total = 0;
  for (const e of ecritures) {
    if (cleCompte(e.vers) === cle) total += e.montant;
    if (cleCompte(e.de) === cle) total -= e.montant;
  }
  return total;
}

export function soldes(ecritures: readonly Ecriture[]): Map<string, Fcfa> {
  const resultat = new Map<string, Fcfa>();
  for (const e of ecritures) {
    resultat.set(cleCompte(e.vers), (resultat.get(cleCompte(e.vers)) ?? 0) + e.montant);
    resultat.set(cleCompte(e.de), (resultat.get(cleCompte(e.de)) ?? 0) - e.montant);
  }
  return resultat;
}

const EXTERNE: RefCompte = { type: TypeCompte.EXTERNE };
const ATTENTE: RefCompte = { type: TypeCompte.ATTENTE_PAIEMENTS };
const PLATEFORME: RefCompte = { type: TypeCompte.PLATEFORME };

export interface ClotureCommande {
  commandeId: string;
  livreurId: string;
  depotId: string;
  prixGaz: Fcfa;
  fraisLivraison: Fcfa;
  consigne: Fcfa;
  commissionPct: number;
}

/** Paiement Mobile Money réussi : l'argent arrive sur le compte d'attente de la plateforme. */
export function ecrituresPaiementMobileMoney(commandeId: string, montant: Fcfa): Ecriture[] {
  const ecritures = [
    { transactionId: `paiement:${commandeId}`, de: EXTERNE, vers: ATTENTE, montant, motif: 'Paiement Mobile Money reçu' },
  ];
  verifierEcritures(ecritures);
  return ecritures;
}

/** Clôture d'une commande payée par Mobile Money : l'attente est répartie entre dépôt, livreur et plateforme. */
export function ecrituresClotureMobileMoney(c: ClotureCommande): Ecriture[] {
  const { livreur, plateforme } = repartirFraisLivraison(c.fraisLivraison, c.commissionPct);
  const t = `cloture:${c.commandeId}`;
  const depot: RefCompte = { type: TypeCompte.DEPOT, proprietaireId: c.depotId };
  const compteLivreur: RefCompte = { type: TypeCompte.LIVREUR, proprietaireId: c.livreurId };
  const ecritures: Ecriture[] = [
    { transactionId: t, de: ATTENTE, vers: depot, montant: c.prixGaz + c.consigne, motif: 'Reversement gaz (+ consigne) au dépôt' },
    { transactionId: t, de: ATTENTE, vers: compteLivreur, montant: livreur, motif: 'Gain de course' },
    { transactionId: t, de: ATTENTE, vers: PLATEFORME, montant: plateforme, motif: 'Commission plateforme' },
  ].filter((e) => e.montant > 0);
  verifierEcritures(ecritures);
  return ecritures;
}

/**
 * Clôture d'une commande payée en espèces : le livreur a encaissé le client et
 * remis le gaz au gérant. Seule la commission est due à la plateforme, prélevée
 * sur le portefeuille du livreur (son solde peut devenir négatif).
 */
export function ecrituresClotureEspeces(c: ClotureCommande): Ecriture[] {
  const { plateforme } = repartirFraisLivraison(c.fraisLivraison, c.commissionPct);
  const ecritures: Ecriture[] = [
    {
      transactionId: `cloture:${c.commandeId}`,
      de: { type: TypeCompte.LIVREUR, proprietaireId: c.livreurId },
      vers: PLATEFORME,
      montant: plateforme,
      motif: 'Commission sur course en espèces',
    },
  ].filter((e) => e.montant > 0);
  verifierEcritures(ecritures);
  return ecritures;
}
