import { TARIFS_DEFAUT, totalCommande, verifierTransition } from '@gazexpress/business-rules';
import {
  Acteur,
  StatutCommande as S,
  TypeOperation,
  type Acteur as ActeurT,
  type StatutCommande,
} from '@gazexpress/shared-types';
import { ErreurApi, type GazExpressApi } from '../api';
import type { Commande, Notation, NouvelleCommande } from '../types';
import {
  ADRESSES,
  CODE_OTP_DEMO,
  FAVORI_PAR_ADRESSE,
  LIVREURS,
  MARQUES,
  UTILISATEUR,
} from './donnees';

/**
 * API fictive : données en mémoire, latence réseau simulée,
 * et progression automatique des statuts pour voir le parcours complet.
 * Chaque changement de statut passe par la même table de transitions que le serveur.
 */

/** Copie profonde des données simulées ; les références d'images (require) sont conservées telles quelles. */
function copie<T>(v: T): T {
  if (Array.isArray(v)) return v.map(copie) as T;
  if (v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) {
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k.startsWith('image') ? x : copie(x)])) as T;
  }
  return v;
}

const LATENCE_MS = 350;
/** Durée de chaque étape simulée (attribution → arrivée chez le client). */
const ETAPE_MS = 6_000;

const attendre = <T>(valeur: T, ms = LATENCE_MS) =>
  new Promise<T>((resolve) => setTimeout(() => resolve(copie(valeur)), ms));

const commandes = new Map<string, Commande & { debut: number }>();
const notations = new Map<string, Notation>();
let sequence = 1041;

function codeSecours(): string {
  return String(Math.floor(100_000 + Math.random() * 900_000));
}

function changerStatut(c: Commande, vers: StatutCommande, acteur: ActeurT, motif?: string) {
  const verdict = verifierTransition(c.statut, vers, acteur, motif);
  if (!verdict.ok) throw new ErreurApi(`Transition refusée : ${c.statut} → ${vers}`, verdict.refus);
  c.statut = vers;
  if (motif) c.motifException = motif;
}

/** Fait avancer une commande fictive selon le temps écoulé, jusqu'à l'arrivée du livreur. */
function simulerProgression(c: Commande & { debut: number }) {
  const etapes: [StatutCommande, ActeurT][] = [
    [S.ASSIGNEE_LIVREUR, Acteur.LIVREUR],
    [S.EN_COURS_RETRAIT_DEPOT, Acteur.SYSTEME],
    [S.EN_ROUTE_CLIENT, Acteur.GERANT_DEPOT],
    [S.ARRIVE_DESTINATION, Acteur.SYSTEME],
  ];
  const ecoule = Date.now() - c.debut;
  const atteintes = Math.min(etapes.length, Math.floor(ecoule / ETAPE_MS));
  for (let i = 0; i < atteintes; i++) {
    const [vers, acteur] = etapes[i]!;
    const ordre = [S.EN_ATTENTE_ATTRIBUTION, ...etapes.map((e) => e[0])];
    if (ordre.indexOf(c.statut) < ordre.indexOf(vers)) changerStatut(c, vers, acteur);
  }
  if (c.statut !== S.EN_ATTENTE_ATTRIBUTION && !c.livreur) {
    const favori = FAVORI_PAR_ADRESSE[c.adresse.id];
    c.livreur = LIVREURS.find((l) => l.id === favori) ?? LIVREURS[0]!;
  }
  if (c.statut === S.EN_ROUTE_CLIENT) {
    const restant = ETAPE_MS * 4 - ecoule;
    c.etaMinutes = Math.max(1, Math.ceil(restant / 1000));
  } else if (c.statut === S.ASSIGNEE_LIVREUR || c.statut === S.EN_COURS_RETRAIT_DEPOT) {
    c.etaMinutes = 12;
  } else {
    c.etaMinutes = null;
  }
}

function trouver(id: string) {
  const c = commandes.get(id);
  if (!c) throw new ErreurApi('Commande introuvable', 'INTROUVABLE');
  return c;
}

function creerHistorique() {
  const marque = MARQUES[0]!;
  const offre = marque.formats[1]!;
  const prixGaz = offre.prixGaz ?? 0;
  const c: Commande & { debut: number } = {
    id: 'GX-1040',
    creeLe: new Date(Date.now() - 1000 * 60 * 60 * 24 * 19).toISOString(),
    marque: marque.nom,
    format: offre.format,
    typeOperation: TypeOperation.ECHANGE,
    statut: S.CLOTUREE_RECONCILIEE,
    prixGaz,
    fraisLivraison: TARIFS_DEFAUT.fraisLivraison,
    consigne: 0,
    total: prixGaz + TARIFS_DEFAUT.fraisLivraison,
    paiement: { mode: 'MOBILE_MONEY', operateur: 'ORANGE_MONEY', numero: UTILISATEUR.telephone },
    adresse: ADRESSES[0]!,
    livreur: LIVREURS[0]!,
    etaMinutes: null,
    codeSecours: '000000',
    note: 5,
    debut: 0,
  };
  commandes.set(c.id, c);
}
creerHistorique();

export const mockApi: GazExpressApi = {
  async demanderCode() {
    await attendre(null, 700);
  },

  async verifierCode(_telephone, code) {
    await attendre(null, 600);
    if (code !== CODE_OTP_DEMO) throw new ErreurApi('Code incorrect', 'CODE_INVALIDE');
    return copie(UTILISATEUR);
  },

  getProfil: () => attendre(UTILISATEUR),
  getAdresses: () => attendre(ADRESSES),
  getMarques: () => attendre(MARQUES),

  async getMarque(id) {
    const m = MARQUES.find((x) => x.id === id);
    if (!m) throw new ErreurApi('Marque inconnue', 'INTROUVABLE');
    return attendre(m);
  },

  async getLivreurFavori(adresseId) {
    const id = FAVORI_PAR_ADRESSE[adresseId];
    return attendre(LIVREURS.find((l) => l.id === id) ?? null);
  },

  async getDerniereCommande() {
    const liste = [...commandes.values()].sort((a, b) => b.creeLe.localeCompare(a.creeLe));
    return attendre(liste[0] ?? null);
  },

  async getCommandes() {
    for (const c of commandes.values()) simulerProgression(c);
    return attendre([...commandes.values()].sort((a, b) => b.creeLe.localeCompare(a.creeLe)));
  },

  async getCommande(id) {
    const c = trouver(id);
    simulerProgression(c);
    return attendre(c, 150);
  },

  async creerCommande(n: NouvelleCommande) {
    const marque = MARQUES.find((m) => m.id === n.marqueId);
    const offre = marque?.formats.find((f) => f.format === n.format);
    if (!marque || !offre || offre.prixGaz === null) throw new ErreurApi('Produit indisponible', 'INDISPONIBLE');
    const adresse = ADRESSES.find((a) => a.id === n.adresseId);
    if (!adresse) throw new ErreurApi('Adresse inconnue', 'INTROUVABLE');
    const consigne = n.typeOperation === TypeOperation.CONSIGNE ? (offre.consigne ?? 0) : 0;
    const c: Commande & { debut: number } = {
      id: `GX-${sequence++}`,
      creeLe: new Date().toISOString(),
      marque: marque.nom,
      format: n.format,
      typeOperation: n.typeOperation,
      statut: S.EN_ATTENTE_ATTRIBUTION,
      prixGaz: offre.prixGaz,
      fraisLivraison: TARIFS_DEFAUT.fraisLivraison,
      consigne,
      total: totalCommande({
        prixGaz: offre.prixGaz,
        fraisLivraison: TARIFS_DEFAUT.fraisLivraison,
        consigne,
        type: n.typeOperation,
      }),
      paiement: n.paiement,
      adresse,
      livreur: null,
      etaMinutes: null,
      codeSecours: codeSecours(),
      debut: Date.now(),
    };
    commandes.set(c.id, c);
    // Paiement Mobile Money : attente de validation sur le téléphone du client.
    return attendre(c, n.paiement.mode === 'MOBILE_MONEY' ? 2_200 : 600);
  },

  async validerReception(id) {
    const c = trouver(id);
    simulerProgression(c);
    changerStatut(c, S.LIVREE_EN_ATTENTE_RETOUR, Acteur.CLIENT);
    return attendre(c, 800);
  },

  async refuserBouteille(id, motif) {
    const c = trouver(id);
    simulerProgression(c);
    changerStatut(c, S.ECHEC_LIVRAISON, Acteur.CLIENT, motif);
    return attendre(c);
  },

  async noterCommande(id, notation) {
    const c = trouver(id);
    notations.set(id, notation);
    c.note = notation.note;
    await attendre(null);
  },
};
