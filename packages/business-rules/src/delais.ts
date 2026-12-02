/**
 * Délais et escalades (architecture v1.1 §4.3). Valeurs de départ en millisecondes,
 * à ajuster après le pilote. Chaque délai devient une tâche BullMQ annulée dès que
 * la commande change de statut.
 */
const SECONDE = 1_000;
const MINUTE = 60 * SECONDE;
const HEURE = 60 * MINUTE;

export const DELAIS = {
  exclusiviteLivreurFavori: 40 * SECONDE,
  attributionProposerAnnulation: 10 * MINUTE,
  attributionAnnulationAuto: 20 * MINUTE,
  arriveeAuDepot: 15 * MINUTE,
  validationGerant: 10 * MINUTE,
  margeTrajetClient: 15 * MINUTE,
  gpsImmobileAlerte: 10 * MINUTE,
  attenteClientAvantAbsent: 10 * MINUTE,
  comptoirSansActionGerant: 15 * MINUTE,
  retourDepotAlerte: 60 * MINUTE,
  retourDepotLitige: 3 * HEURE,
  validiteQrCode: 30 * SECONDE,
} as const;

export type NomDelai = keyof typeof DELAIS;
