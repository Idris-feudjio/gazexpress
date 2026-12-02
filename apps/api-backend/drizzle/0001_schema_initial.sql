CREATE TYPE "public"."mode_paiement" AS ENUM('MOBILE_MONEY', 'ESPECES');--> statement-breakpoint
CREATE TYPE "public"."operateur" AS ENUM('ORANGE_MONEY', 'MTN_MOMO');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('CLIENT', 'LIVREUR', 'GERANT_DEPOT', 'ADMIN');--> statement-breakpoint
CREATE TYPE "public"."statut_commande" AS ENUM('EN_ATTENTE_ATTRIBUTION', 'ASSIGNEE_LIVREUR', 'EN_COURS_RETRAIT_DEPOT', 'EN_ROUTE_CLIENT', 'ARRIVE_DESTINATION', 'LIVREE_EN_ATTENTE_RETOUR', 'CLOTUREE_RECONCILIEE', 'ANNULEE', 'ECHEC_LIVRAISON', 'CLOTUREE_SANS_VENTE', 'LITIGE', 'CLOTUREE_AVEC_SAISIE');--> statement-breakpoint
CREATE TYPE "public"."statut_kyc" AS ENUM('EN_ATTENTE', 'VALIDE', 'REJETE');--> statement-breakpoint
CREATE TYPE "public"."statut_livreur" AS ENUM('LIBRE', 'OCCUPE', 'HORS_LIGNE', 'BLOQUE');--> statement-breakpoint
CREATE TYPE "public"."statut_paiement" AS ENUM('DEMANDE', 'EN_ATTENTE_VALIDATION', 'REUSSI', 'ECHOUE', 'EXPIRE', 'REMBOURSE');--> statement-breakpoint
CREATE TYPE "public"."statut_retrait" AS ENUM('DEMANDE', 'VERIFICATION_TITULAIRE', 'EN_COURS', 'REUSSI', 'ECHOUE', 'REJETE');--> statement-breakpoint
CREATE TYPE "public"."type_compte" AS ENUM('CLIENT', 'LIVREUR', 'DEPOT', 'PLATEFORME', 'CAUTIONS', 'ATTENTE_PAIEMENTS', 'EXTERNE');--> statement-breakpoint
CREATE TYPE "public"."type_operation" AS ENUM('ECHANGE', 'CONSIGNE');--> statement-breakpoint
CREATE TABLE "adresses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"libelle" text NOT NULL,
	"position" geometry(Point, 4326) NOT NULL,
	"repere_visuel" text NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"action" text NOT NULL,
	"cible" text NOT NULL,
	"details" jsonb,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "commande_transitions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"commande_id" uuid NOT NULL,
	"de" "statut_commande" NOT NULL,
	"vers" "statut_commande" NOT NULL,
	"acteur" text NOT NULL,
	"acteur_user_id" uuid,
	"position" geometry(Point, 4326),
	"motif" text,
	"horodatage" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "commandes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"adresse_id" uuid NOT NULL,
	"depot_id" uuid NOT NULL,
	"livreur_id" uuid,
	"marque" text NOT NULL,
	"format_kg" numeric(4, 1) NOT NULL,
	"type_initial" "type_operation" NOT NULL,
	"type_final" "type_operation" NOT NULL,
	"statut" "statut_commande" DEFAULT 'EN_ATTENTE_ATTRIBUTION' NOT NULL,
	"prix_gaz" integer DEFAULT 0 NOT NULL,
	"frais_livraison" integer DEFAULT 0 NOT NULL,
	"montant_consigne" integer DEFAULT 0 NOT NULL,
	"mode_paiement" "mode_paiement" NOT NULL,
	"motif_exception" text,
	"photo_vide_cle" text,
	"code_secours_hash" text,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	"maj_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "comptes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"type" "type_compte" NOT NULL,
	"proprietaire_id" uuid
);
--> statement-breakpoint
CREATE TABLE "depots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"zone_id" uuid NOT NULL,
	"gerant_user_id" uuid,
	"nom_commercial" text NOT NULL,
	"position" geometry(Point, 4326) NOT NULL,
	"actif" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ecritures" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"transaction_id" text NOT NULL,
	"de_compte_id" uuid NOT NULL,
	"vers_compte_id" uuid NOT NULL,
	"montant" integer NOT NULL,
	"motif" text NOT NULL,
	"horodatage" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "favoris_livreurs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"adresse_id" uuid NOT NULL,
	"livreur_id" uuid NOT NULL,
	"actif" boolean DEFAULT true NOT NULL,
	"recommande_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fonds_securite" (
	"livreur_id" uuid PRIMARY KEY NOT NULL,
	"montant_requis" integer DEFAULT 0 NOT NULL,
	"montant_verse" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "idempotency_keys" (
	"cle" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid,
	"route" text NOT NULL,
	"reponse" jsonb,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "kyc_documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"livreur_id" uuid NOT NULL,
	"type" text NOT NULL,
	"cle_stockage" text NOT NULL,
	"statut" "statut_kyc" DEFAULT 'EN_ATTENTE' NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "litiges" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"commande_id" uuid NOT NULL,
	"motif" text NOT NULL,
	"version_livreur" text,
	"decision" text,
	"montant_saisi" integer DEFAULT 0 NOT NULL,
	"admin_id" uuid,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	"resolu_le" timestamp with time zone,
	CONSTRAINT "litiges_commande_id_unique" UNIQUE("commande_id")
);
--> statement-breakpoint
CREATE TABLE "livreurs" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"zone_id" uuid NOT NULL,
	"statut" "statut_livreur" DEFAULT 'HORS_LIGNE' NOT NULL,
	"statut_kyc" "statut_kyc" DEFAULT 'EN_ATTENTE' NOT NULL,
	"position" geometry(Point, 4326),
	"note_moyenne" real,
	"nb_recommandations" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notations" (
	"commande_id" uuid PRIMARY KEY NOT NULL,
	"note" integer NOT NULL,
	"tags" text[] DEFAULT '{}'::text[] NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "paiements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"commande_id" uuid NOT NULL,
	"operateur" "operateur" NOT NULL,
	"numero" text NOT NULL,
	"montant" integer NOT NULL,
	"statut" "statut_paiement" DEFAULT 'DEMANDE' NOT NULL,
	"ref_agregateur" text,
	"expire_le" timestamp with time zone,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "paiements_ref_agregateur_unique" UNIQUE("ref_agregateur")
);
--> statement-breakpoint
CREATE TABLE "retraits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"livreur_id" uuid NOT NULL,
	"operateur" "operateur" NOT NULL,
	"numero" text NOT NULL,
	"montant" integer NOT NULL,
	"frais" integer DEFAULT 0 NOT NULL,
	"titulaire_verifie" boolean DEFAULT false NOT NULL,
	"statut" "statut_retrait" DEFAULT 'DEMANDE' NOT NULL,
	"ref_agregateur" text,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "retraits_ref_agregateur_unique" UNIQUE("ref_agregateur")
);
--> statement-breakpoint
CREATE TABLE "stock_depot" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"depot_id" uuid NOT NULL,
	"marque" text NOT NULL,
	"format_kg" numeric(4, 1) NOT NULL,
	"disponible" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tarifs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"zone_id" uuid NOT NULL,
	"depot_id" uuid,
	"marque" text NOT NULL,
	"format_kg" numeric(4, 1) NOT NULL,
	"prix_gaz" integer DEFAULT 0 NOT NULL,
	"consigne" integer DEFAULT 0 NOT NULL,
	"frais_livraison" integer DEFAULT 0 NOT NULL,
	"commission_pct" integer DEFAULT 25 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"telephone" text NOT NULL,
	"role" "role" NOT NULL,
	"nom" text,
	"actif" boolean DEFAULT true NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_telephone_unique" UNIQUE("telephone")
);
--> statement-breakpoint
CREATE TABLE "zones" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nom" text NOT NULL,
	"polygone" geometry(Polygon, 4326) NOT NULL,
	"actif" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
ALTER TABLE "adresses" ADD CONSTRAINT "adresses_client_id_users_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "commande_transitions" ADD CONSTRAINT "commande_transitions_commande_id_commandes_id_fk" FOREIGN KEY ("commande_id") REFERENCES "public"."commandes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "commande_transitions" ADD CONSTRAINT "commande_transitions_acteur_user_id_users_id_fk" FOREIGN KEY ("acteur_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "commandes" ADD CONSTRAINT "commandes_client_id_users_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "commandes" ADD CONSTRAINT "commandes_adresse_id_adresses_id_fk" FOREIGN KEY ("adresse_id") REFERENCES "public"."adresses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "commandes" ADD CONSTRAINT "commandes_depot_id_depots_id_fk" FOREIGN KEY ("depot_id") REFERENCES "public"."depots"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "commandes" ADD CONSTRAINT "commandes_livreur_id_livreurs_user_id_fk" FOREIGN KEY ("livreur_id") REFERENCES "public"."livreurs"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "depots" ADD CONSTRAINT "depots_zone_id_zones_id_fk" FOREIGN KEY ("zone_id") REFERENCES "public"."zones"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "depots" ADD CONSTRAINT "depots_gerant_user_id_users_id_fk" FOREIGN KEY ("gerant_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ecritures" ADD CONSTRAINT "ecritures_de_compte_id_comptes_id_fk" FOREIGN KEY ("de_compte_id") REFERENCES "public"."comptes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ecritures" ADD CONSTRAINT "ecritures_vers_compte_id_comptes_id_fk" FOREIGN KEY ("vers_compte_id") REFERENCES "public"."comptes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "favoris_livreurs" ADD CONSTRAINT "favoris_livreurs_adresse_id_adresses_id_fk" FOREIGN KEY ("adresse_id") REFERENCES "public"."adresses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "favoris_livreurs" ADD CONSTRAINT "favoris_livreurs_livreur_id_livreurs_user_id_fk" FOREIGN KEY ("livreur_id") REFERENCES "public"."livreurs"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fonds_securite" ADD CONSTRAINT "fonds_securite_livreur_id_livreurs_user_id_fk" FOREIGN KEY ("livreur_id") REFERENCES "public"."livreurs"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "idempotency_keys" ADD CONSTRAINT "idempotency_keys_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kyc_documents" ADD CONSTRAINT "kyc_documents_livreur_id_livreurs_user_id_fk" FOREIGN KEY ("livreur_id") REFERENCES "public"."livreurs"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "litiges" ADD CONSTRAINT "litiges_commande_id_commandes_id_fk" FOREIGN KEY ("commande_id") REFERENCES "public"."commandes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "litiges" ADD CONSTRAINT "litiges_admin_id_users_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "livreurs" ADD CONSTRAINT "livreurs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "livreurs" ADD CONSTRAINT "livreurs_zone_id_zones_id_fk" FOREIGN KEY ("zone_id") REFERENCES "public"."zones"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notations" ADD CONSTRAINT "notations_commande_id_commandes_id_fk" FOREIGN KEY ("commande_id") REFERENCES "public"."commandes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "paiements" ADD CONSTRAINT "paiements_commande_id_commandes_id_fk" FOREIGN KEY ("commande_id") REFERENCES "public"."commandes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "retraits" ADD CONSTRAINT "retraits_livreur_id_livreurs_user_id_fk" FOREIGN KEY ("livreur_id") REFERENCES "public"."livreurs"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_depot" ADD CONSTRAINT "stock_depot_depot_id_depots_id_fk" FOREIGN KEY ("depot_id") REFERENCES "public"."depots"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tarifs" ADD CONSTRAINT "tarifs_zone_id_zones_id_fk" FOREIGN KEY ("zone_id") REFERENCES "public"."zones"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tarifs" ADD CONSTRAINT "tarifs_depot_id_depots_id_fk" FOREIGN KEY ("depot_id") REFERENCES "public"."depots"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "transitions_commande_idx" ON "commande_transitions" USING btree ("commande_id");--> statement-breakpoint
CREATE INDEX "commandes_statut_idx" ON "commandes" USING btree ("statut");--> statement-breakpoint
CREATE UNIQUE INDEX "une_course_active_par_livreur" ON "commandes" USING btree ("livreur_id") WHERE "commandes"."statut" in ('ASSIGNEE_LIVREUR','EN_COURS_RETRAIT_DEPOT','EN_ROUTE_CLIENT','ARRIVE_DESTINATION','LIVREE_EN_ATTENTE_RETOUR','ECHEC_LIVRAISON');--> statement-breakpoint
CREATE UNIQUE INDEX "compte_unique" ON "comptes" USING btree ("type","proprietaire_id");--> statement-breakpoint
CREATE INDEX "depots_position_idx" ON "depots" USING gist ("position");--> statement-breakpoint
CREATE INDEX "ecritures_de_idx" ON "ecritures" USING btree ("de_compte_id");--> statement-breakpoint
CREATE INDEX "ecritures_vers_idx" ON "ecritures" USING btree ("vers_compte_id");--> statement-breakpoint
CREATE UNIQUE INDEX "favori_actif_par_adresse" ON "favoris_livreurs" USING btree ("adresse_id") WHERE "favoris_livreurs"."actif";--> statement-breakpoint
CREATE INDEX "livreurs_position_idx" ON "livreurs" USING gist ("position");--> statement-breakpoint
CREATE UNIQUE INDEX "stock_depot_unique" ON "stock_depot" USING btree ("depot_id","marque","format_kg");