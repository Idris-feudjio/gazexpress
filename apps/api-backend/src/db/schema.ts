import { sql } from 'drizzle-orm';
import {
  boolean,
  customType,
  geometry,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import {
  ModePaiement,
  Operateur,
  Role,
  StatutCommande,
  StatutKyc,
  StatutLivreur,
  StatutPaiement,
  StatutRetrait,
  TypeCompte,
  TypeOperation,
} from '@gazexpress/shared-types';

/**
 * Schéma de base de données GazExpress (PostgreSQL 16 + PostGIS).
 * Montants : entiers FCFA. Positions : geometry(Point, 4326), zones : geometry(Polygon, 4326).
 * Les énumérations reprennent exactement celles de @gazexpress/shared-types.
 */

const valeurs = <T extends Record<string, string>>(o: T) =>
  Object.values(o) as [T[keyof T], ...T[keyof T][]];

/** Polygone PostGIS (zones). Drizzle ne type nativement que les points. */
const polygon = customType<{ data: string; driverData: string }>({
  dataType: () => 'geometry(Polygon, 4326)',
});

const point = (nom: string) => geometry(nom, { type: 'point', mode: 'xy', srid: 4326 });
const creeLe = () => timestamp('cree_le', { withTimezone: true }).notNull().defaultNow();
const fcfa = (nom: string) => integer(nom).notNull().default(0);

// ---------------------------------------------------------------------------
// Énumérations
// ---------------------------------------------------------------------------

export const roleEnum = pgEnum('role', valeurs(Role));
export const statutCommandeEnum = pgEnum('statut_commande', valeurs(StatutCommande));
export const statutLivreurEnum = pgEnum('statut_livreur', valeurs(StatutLivreur));
export const statutKycEnum = pgEnum('statut_kyc', valeurs(StatutKyc));
export const typeOperationEnum = pgEnum('type_operation', valeurs(TypeOperation));
export const modePaiementEnum = pgEnum('mode_paiement', valeurs(ModePaiement));
export const operateurEnum = pgEnum('operateur', valeurs(Operateur));
export const statutPaiementEnum = pgEnum('statut_paiement', valeurs(StatutPaiement));
export const statutRetraitEnum = pgEnum('statut_retrait', valeurs(StatutRetrait));
export const typeCompteEnum = pgEnum('type_compte', valeurs(TypeCompte));

// ---------------------------------------------------------------------------
// Comptes utilisateurs
// ---------------------------------------------------------------------------

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  telephone: text('telephone').notNull().unique(),
  role: roleEnum('role').notNull(),
  nom: text('nom'),
  actif: boolean('actif').notNull().default(true),
  creeLe: creeLe(),
});

/** Un code OTP envoyé par SMS. Seul le plus récent d'un numéro est valable. Le code n'est stocké que haché. */
export const otpRequests = pgTable(
  'otp_requests',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    telephone: text('telephone').notNull(),
    codeHash: text('code_hash').notNull(),
    tentatives: integer('tentatives').notNull().default(0),
    expireLe: timestamp('expire_le', { withTimezone: true }).notNull(),
    consommeLe: timestamp('consomme_le', { withTimezone: true }),
    creeLe: creeLe(),
  },
  (t) => [index('otp_telephone_idx').on(t.telephone, t.creeLe)],
);

/**
 * Une connexion d'un appareil. Le jeton de renouvellement vaut `<id>.<secret>` ;
 * seul le haché du secret courant est stocké, et il change à chaque renouvellement.
 */
export const sessions = pgTable(
  'sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull().references(() => users.id),
    secretHash: text('secret_hash').notNull(),
    expireLe: timestamp('expire_le', { withTimezone: true }).notNull(),
    revoqueLe: timestamp('revoque_le', { withTimezone: true }),
    creeLe: creeLe(),
    utiliseLe: timestamp('utilise_le', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('sessions_user_idx').on(t.userId)],
);

// ---------------------------------------------------------------------------
// Réseau : zones, dépôts, stock, tarifs
// ---------------------------------------------------------------------------

export const zones = pgTable('zones', {
  id: uuid('id').primaryKey().defaultRandom(),
  nom: text('nom').notNull(),
  polygone: polygon('polygone').notNull(),
  actif: boolean('actif').notNull().default(true),
});

export const depots = pgTable(
  'depots',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    zoneId: uuid('zone_id').notNull().references(() => zones.id),
    gerantUserId: uuid('gerant_user_id').references(() => users.id),
    nomCommercial: text('nom_commercial').notNull(),
    position: point('position').notNull(),
    actif: boolean('actif').notNull().default(true),
  },
  (t) => [index('depots_position_idx').using('gist', t.position)],
);

export const stockDepot = pgTable(
  'stock_depot',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    depotId: uuid('depot_id').notNull().references(() => depots.id),
    marque: text('marque').notNull(),
    formatKg: numeric('format_kg', { precision: 4, scale: 1 }).notNull(),
    disponible: boolean('disponible').notNull().default(true),
  },
  (t) => [uniqueIndex('stock_depot_unique').on(t.depotId, t.marque, t.formatKg)],
);

export const tarifs = pgTable('tarifs', {
  id: uuid('id').primaryKey().defaultRandom(),
  zoneId: uuid('zone_id').notNull().references(() => zones.id),
  /** Null = tarif de la zone ; renseigné = surcharge pour un dépôt. */
  depotId: uuid('depot_id').references(() => depots.id),
  marque: text('marque').notNull(),
  formatKg: numeric('format_kg', { precision: 4, scale: 1 }).notNull(),
  prixGaz: fcfa('prix_gaz'),
  consigne: fcfa('consigne'),
  fraisLivraison: fcfa('frais_livraison'),
  commissionPct: integer('commission_pct').notNull().default(25),
});

// ---------------------------------------------------------------------------
// Livreurs
// ---------------------------------------------------------------------------

export const livreurs = pgTable(
  'livreurs',
  {
    userId: uuid('user_id').primaryKey().references(() => users.id),
    zoneId: uuid('zone_id').notNull().references(() => zones.id),
    statut: statutLivreurEnum('statut').notNull().default('HORS_LIGNE'),
    statutKyc: statutKycEnum('statut_kyc').notNull().default('EN_ATTENTE'),
    position: point('position'),
    noteMoyenne: real('note_moyenne'),
    nbRecommandations: integer('nb_recommandations').notNull().default(0),
  },
  (t) => [index('livreurs_position_idx').using('gist', t.position)],
);

export const kycDocuments = pgTable('kyc_documents', {
  id: uuid('id').primaryKey().defaultRandom(),
  livreurId: uuid('livreur_id').notNull().references(() => livreurs.userId),
  type: text('type').notNull(),
  cleStockage: text('cle_stockage').notNull(),
  statut: statutKycEnum('statut').notNull().default('EN_ATTENTE'),
  creeLe: creeLe(),
});

export const fondsSecurite = pgTable('fonds_securite', {
  livreurId: uuid('livreur_id').primaryKey().references(() => livreurs.userId),
  montantRequis: fcfa('montant_requis'),
  montantVerse: fcfa('montant_verse'),
});

// ---------------------------------------------------------------------------
// Clients, adresses, favoris
// ---------------------------------------------------------------------------

export const adresses = pgTable('adresses', {
  id: uuid('id').primaryKey().defaultRandom(),
  clientId: uuid('client_id').notNull().references(() => users.id),
  libelle: text('libelle').notNull(),
  position: point('position').notNull(),
  repereVisuel: text('repere_visuel').notNull(),
  creeLe: creeLe(),
});

export const favorisLivreurs = pgTable(
  'favoris_livreurs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    adresseId: uuid('adresse_id').notNull().references(() => adresses.id),
    livreurId: uuid('livreur_id').notNull().references(() => livreurs.userId),
    actif: boolean('actif').notNull().default(true),
    recommandeLe: timestamp('recommande_le', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('favori_actif_par_adresse').on(t.adresseId).where(sql`${t.actif}`)],
);

// ---------------------------------------------------------------------------
// Commandes
// ---------------------------------------------------------------------------

export const commandes = pgTable(
  'commandes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    clientId: uuid('client_id').notNull().references(() => users.id),
    adresseId: uuid('adresse_id').notNull().references(() => adresses.id),
    depotId: uuid('depot_id').notNull().references(() => depots.id),
    livreurId: uuid('livreur_id').references(() => livreurs.userId),
    marque: text('marque').notNull(),
    formatKg: numeric('format_kg', { precision: 4, scale: 1 }).notNull(),
    typeInitial: typeOperationEnum('type_initial').notNull(),
    typeFinal: typeOperationEnum('type_final').notNull(),
    statut: statutCommandeEnum('statut').notNull().default('EN_ATTENTE_ATTRIBUTION'),
    prixGaz: fcfa('prix_gaz'),
    fraisLivraison: fcfa('frais_livraison'),
    montantConsigne: fcfa('montant_consigne'),
    modePaiement: modePaiementEnum('mode_paiement').notNull(),
    motifException: text('motif_exception'),
    photoVideCle: text('photo_vide_cle'),
    codeSecoursHash: text('code_secours_hash'),
    creeLe: creeLe(),
    majLe: timestamp('maj_le', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('commandes_statut_idx').on(t.statut),
    // Un livreur n'a jamais deux commandes actives : garanti aussi côté base.
    uniqueIndex('une_course_active_par_livreur')
      .on(t.livreurId)
      .where(
        sql`${t.statut} in ('ASSIGNEE_LIVREUR','EN_COURS_RETRAIT_DEPOT','EN_ROUTE_CLIENT','ARRIVE_DESTINATION','LIVREE_EN_ATTENTE_RETOUR','ECHEC_LIVRAISON')`,
      ),
  ],
);

export const commandeTransitions = pgTable(
  'commande_transitions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    commandeId: uuid('commande_id').notNull().references(() => commandes.id),
    de: statutCommandeEnum('de').notNull(),
    vers: statutCommandeEnum('vers').notNull(),
    acteur: text('acteur').notNull(),
    acteurUserId: uuid('acteur_user_id').references(() => users.id),
    position: point('position'),
    motif: text('motif'),
    horodatage: timestamp('horodatage', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('transitions_commande_idx').on(t.commandeId)],
);

export const notations = pgTable('notations', {
  commandeId: uuid('commande_id').primaryKey().references(() => commandes.id),
  note: integer('note').notNull(),
  tags: text('tags').array().notNull().default(sql`'{}'::text[]`),
  creeLe: creeLe(),
});

export const litiges = pgTable('litiges', {
  id: uuid('id').primaryKey().defaultRandom(),
  commandeId: uuid('commande_id').notNull().unique().references(() => commandes.id),
  motif: text('motif').notNull(),
  versionLivreur: text('version_livreur'),
  decision: text('decision'),
  montantSaisi: fcfa('montant_saisi'),
  adminId: uuid('admin_id').references(() => users.id),
  creeLe: creeLe(),
  resoluLe: timestamp('resolu_le', { withTimezone: true }),
});

// ---------------------------------------------------------------------------
// Argent : paiements, retraits, journal en partie double
// ---------------------------------------------------------------------------

export const paiements = pgTable('paiements', {
  id: uuid('id').primaryKey().defaultRandom(),
  commandeId: uuid('commande_id').notNull().references(() => commandes.id),
  operateur: operateurEnum('operateur').notNull(),
  numero: text('numero').notNull(),
  montant: integer('montant').notNull(),
  statut: statutPaiementEnum('statut').notNull().default('DEMANDE'),
  refAgregateur: text('ref_agregateur').unique(),
  expireLe: timestamp('expire_le', { withTimezone: true }),
  creeLe: creeLe(),
});

export const retraits = pgTable('retraits', {
  id: uuid('id').primaryKey().defaultRandom(),
  livreurId: uuid('livreur_id').notNull().references(() => livreurs.userId),
  operateur: operateurEnum('operateur').notNull(),
  numero: text('numero').notNull(),
  montant: integer('montant').notNull(),
  frais: fcfa('frais'),
  titulaireVerifie: boolean('titulaire_verifie').notNull().default(false),
  statut: statutRetraitEnum('statut').notNull().default('DEMANDE'),
  refAgregateur: text('ref_agregateur').unique(),
  creeLe: creeLe(),
});

export const comptes = pgTable(
  'comptes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    type: typeCompteEnum('type').notNull(),
    proprietaireId: uuid('proprietaire_id'),
  },
  (t) => [uniqueIndex('compte_unique').on(t.type, t.proprietaireId)],
);

export const ecritures = pgTable(
  'ecritures',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    transactionId: text('transaction_id').notNull(),
    deCompteId: uuid('de_compte_id').notNull().references(() => comptes.id),
    versCompteId: uuid('vers_compte_id').notNull().references(() => comptes.id),
    montant: integer('montant').notNull(),
    motif: text('motif').notNull(),
    horodatage: timestamp('horodatage', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('ecritures_de_idx').on(t.deCompteId), index('ecritures_vers_idx').on(t.versCompteId)],
);

// ---------------------------------------------------------------------------
// Technique : idempotence et audit
// ---------------------------------------------------------------------------

export const idempotencyKeys = pgTable('idempotency_keys', {
  cle: uuid('cle').primaryKey(),
  userId: uuid('user_id').references(() => users.id),
  route: text('route').notNull(),
  reponse: jsonb('reponse'),
  creeLe: creeLe(),
});

export const auditLog = pgTable('audit_log', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id),
  action: text('action').notNull(),
  cible: text('cible').notNull(),
  details: jsonb('details'),
  creeLe: creeLe(),
});
