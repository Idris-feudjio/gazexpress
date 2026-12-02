# Architecture Technique & Stack Technologique — GAZEXPRESS

**Version :** 1.1 (alignée sur le PRD v1.1, la machine à états corrigée et les maquettes GazExpress)
**Projet :** GAZEXPRESS — Livraison de gaz à domicile
**Architecture cible :** Monorepo TypeScript full-stack (mobile-first, temps réel, géospatial)
**Devise & contexte :** FCFA — réseaux mobiles à connectivité variable, paiements Mobile Money (Orange Money, MTN MoMo)

### Changements par rapport à la v1.0
- Machine à états de commande passée de **7 à 12 statuts**, avec une table de transitions partagée.
- **Tous les délais et escalades** gérés par BullMQ (plus seulement le délai du livreur favori).
- **Retraits livreur** vers Orange Money / MTN ajoutés (choix de l'opérateur, numéro prérempli modifiable, vérification du titulaire).
- **Journal comptable en partie double**, cycle de vie des paiements, idempotence et réconciliation quotidienne.
- Règles mobiles précisées : push + rechargement, GPS en arrière-plan, QR signé, code de secours.
- ORM tranché pour **Drizzle** (support PostGIS natif), portail admin complété, tests, CI et données personnelles ajoutés.

---

## 1. Vue d'ensemble

Trois applications clientes connectées à un backend modulaire :

1. **App mobile Client (`GazExpress`)** — React Native (Expo). Choix de la marque puis du format, échange ou consigne, paiement, suivi en direct, contrôle de la bouteille, validation par QR ou code de secours, notation et livreur recommandé.
2. **App mobile Partenaire (`GazExpress Partenaire`)** — React Native (Expo), un seul binaire, routage selon le rôle :
   - `LIVREUR` (téléphone) : disponibilité, courses, contrôle du vide, QR, portefeuille, historique, retraits.
   - `GERANT_DEPOT` (tablette en priorité, téléphone possible) : stock, sorties à valider, retours et encaissements, retours pleins.
3. **Portail web Admin (`GazExpress Admin`)** — React (Vite). Zones et tarifs, dépôts, KYC, cautions, litiges, retraits, journal comptable, audit.
4. **Backend** — Node.js (NestJS) + PostgreSQL 16 / PostGIS + Redis (BullMQ) + Socket.io.

Tout le code partagé (types, statuts, transitions, schémas Zod, calculs d'argent) vit dans des packages communs au mobile et au serveur.

---

## 2. Stack mobile (React Native)

| Brique | Technologie | Usage dans GazExpress |
| :--- | :--- | :--- |
| Framework | **React Native + Expo (SDK récent)** | Accès natif (GPS, caméra, notifications), builds EAS, mises à jour à distance (EAS Update) pour les correctifs JS. |
| Langage | **TypeScript strict** | Montants en FCFA typés en entiers, statuts et transitions typés. |
| Navigation | **Expo Router** | Groupes par rôle : `/(client)`, `/(livreur)`, `/(gerant)`. |
| UI | **NativeWind (Tailwind)** | Thème « Braise » repris de la planche *Système de design* (voir §2.1). Gros boutons (≥ 44 pt), fort contraste pour l'extérieur. |
| État & réseau | **TanStack Query + Zustand** | TanStack Query : cache, rechargement, reprises après coupure. Zustand : session, panier, brouillons. |
| Formulaires | **React Hook Form + Zod** | Repère visuel obligatoire, numéros de téléphone (+237), montants. Schémas partagés avec le serveur. |
| Carte & GPS | **react-native-maps + expo-location + expo-task-manager** | Épingle client, suivi du livreur **en arrière-plan** (voir §5.3). |
| QR | **expo-camera + react-native-qrcode-svg** | QR dynamique plein écran côté livreur, scan côté client. |
| Notifications | **expo-notifications + FCM / APNs** | Alertes de course en **priorité haute** avec son dédié (voir §5.4). |
| Polices | **expo-font + @expo-google-fonts/sora, /inter** | Une famille déclarée **par graisse** (`Sora_700Bold`, `Inter_600SemiBold`…), car Android ignore `fontWeight` sur les polices chargées. |

### 2.1 Design system → code
- Les tokens de la planche *Système de design* alimentent `tailwind.config` (couleurs `primary #C93A0E`, `ink #1C1512`, `background #FBF7F3`, `success #15803D`, etc.).
- Rayons 12 / 14 / 16 / 20 / 24, espacements par pas de 4, marges latérales 20, zones sûres via `react-native-safe-area-context`.
- Lueurs radiales du logo : `react-native-svg` (`RadialGradient`), pas de dégradé CSS.
- Largeur des cartes de marque calculée : `(largeur écran − 52) / 2`.
- Images : bouteilles de marque et logos Orange Money / MTN fournis en **@3x**, usage conforme aux chartes des marques et des opérateurs.

---

## 3. Stack backend, données et temps réel

Le backend garantit l'intégrité : aucune bouteille ne sort sans le gérant, aucun livreur ne dépasse sa caution, une course n'a jamais deux livreurs, aucun argent n'est compté deux fois.

| Brique | Technologie | Usage |
| :--- | :--- | :--- |
| API | **NestJS (TypeScript)** | Modules : `Auth`, `Zones`, `Tarifs`, `Depots`, `Stock`, `Commandes`, `Attribution`, `Paiements`, `Portefeuille`, `Retraits`, `FondsSecurite`, `Litiges`, `Notifications`, `Audit`. |
| Base de données | **PostgreSQL 16 + PostGIS** | Transactions ACID, verrous, requêtes de proximité (`ST_DWithin`), polygones de zones. |
| ORM | **Drizzle ORM** *(recommandé)* | Types de colonnes PostGIS natifs, SQL lisible, migrations versionnées. *Alternative : Prisma, mais toutes les requêtes géographiques devront alors être écrites en SQL brut.* |
| Temps réel | **Socket.io + adaptateur Redis** | Statuts et position du livreur quand l'app est ouverte. L'adaptateur Redis permet plusieurs instances du serveur. |
| Tâches & délais | **Redis + BullMQ** | Tous les délais de la machine à états (voir §4.3), envois de notifications, réconciliation quotidienne. |
| Authentification | **OTP SMS + JWT (access + refresh)** | Un compte = **un seul numéro de téléphone**. Rôles `CLIENT`, `LIVREUR`, `GERANT_DEPOT`, `ADMIN`. Limitation des envois d'OTP et des tentatives. |

---

## 4. Règles métier implémentées

### 4.1 Machine à états de la commande (12 statuts)

**Parcours nominal :**
`EN_ATTENTE_ATTRIBUTION` → `ASSIGNEE_LIVREUR` → `EN_COURS_RETRAIT_DEPOT` → `EN_ROUTE_CLIENT` → `ARRIVE_DESTINATION` → `LIVREE_EN_ATTENTE_RETOUR` → `CLOTUREE_RECONCILIEE`

**Statuts d'exception :** `ANNULEE`, `ECHEC_LIVRAISON`, `CLOTUREE_SANS_VENTE`, `LITIGE`, `CLOTUREE_AVEC_SAISIE`

**Mise en œuvre :**
- Une **table des transitions** dans `packages/business-rules` : `{ de, vers, acteur autorisé, garde, motif obligatoire }`. Le serveur refuse toute transition absente de la table ; les apps s'en servent pour n'afficher que les actions possibles.
- Chaque transition est écrite dans `commande_transitions` : acteur, horodatage, position GPS, motif.
- Changement de statut = `UPDATE … WHERE id = ? AND statut = <statut attendu>` dans une transaction. Si aucune ligne n'est modifiée, quelqu'un est passé avant : on renvoie l'état actuel.
- Transitions clés :
  - 1, 2, 3 → `ANNULEE` (client, système, rupture au dépôt) ; 3 → 2 vers un autre dépôt de la zone en cas de rupture.
  - 2, 3 → 1 si le livreur se désiste ou arrive en retard au dépôt.
  - 4, 5 → `ECHEC_LIVRAISON` (incident, client absent après 10 min et 2 appels, bouteille refusée, vide non conforme et consigne refusée) ; 5 → 6 avec bascule en `CONSIGNE` si le client accepte de payer la consigne.
  - `ECHEC_LIVRAISON` → `CLOTUREE_SANS_VENTE` quand le gérant confirme le retour de la pleine (case « défectueuse » possible).
  - 6 ou `ECHEC_LIVRAISON` → `LITIGE` (retard, écart de caisse, vide refusé) ; `LITIGE` → 7 ou `CLOTUREE_AVEC_SAISIE` par décision motivée de l'admin.
  - 6 → 7 **automatiquement** pour une commande en consigne payée par Mobile Money.

**Statut du livreur :** `LIBRE`, `OCCUPE`, `HORS_LIGNE`, `BLOQUE`. L'interrupteur de l'app ne pilote que `LIBRE` ⇄ `HORS_LIGNE`.

### 4.2 Attribution et plafond de caution
- Acceptation d'une course : **une seule transaction** qui verrouille la commande et le livreur, vérifie `statut = LIBRE`, aucune course active, et le plafond (`valeur bouteille + espèces à reverser ≤ fonds de sécurité disponible`).
- Livreur recommandé : notification exclusive pendant **40 s**, puis diffusion aux livreurs libres les plus proches (rayon progressif PostGIS).
- Caution standard : **25 000 FCFA** → une seule commande active à la fois.

### 4.3 Délais et escalades (BullMQ)

| Étape | Délai | Action |
| :--- | :--- | :--- |
| Livreur favori | 40 s | Diffusion à la zone |
| Attribution | 10 min / 20 min | Proposer au client d'attendre ou d'annuler / `ANNULEE` |
| Arrivée au dépôt | 15 min | Alerte, puis réattribution |
| Validation du gérant | 10 min | Relance gérant, puis alerte admin |
| Trajet vers le client | ETA + 15 min ou GPS immobile 10 min | Alerte admin |
| Attente du client | 10 min | Débloque « Client absent » |
| Livreur au comptoir sans action du gérant | 15 min | Alerte admin, clôture forcée possible |
| Retour au dépôt / pleine non rapportée | 60 min / 3 h | Alerte / `LITIGE` |

Règles : identifiant de tâche dérivé de `commande + étape`, **annulation dès que le statut change**, et chaque tâche revérifie le statut avant d'agir (sans effet si elle tourne deux fois).

### 4.4 Tarifs (valeurs de départ)
- Gaz : **12,5 kg = 6 500 FCFA** et **6 kg = 3 500 FCFA** (prix homologués) ; 35 kg : prix fixé par dépôt.
- Consigne 12,5 kg : 17 660 FCFA (tarif courant) ; les autres formats sont fixés par dépôt.
- Exemples à confirmer : livraison 1 000 FCFA, part livreur 75 % / plateforme 25 %.
- Tous les tarifs sont **paramétrés par zone et par dépôt** dans l'admin, jamais codés en dur.

---

## 5. Paiements, portefeuille et sécurité terrain

### 5.1 Argent : règles de base
- **Montants en entiers FCFA** partout (base, API, apps). Jamais de nombres à virgule.
- **Journal comptable en partie double** : chaque mouvement débite un compte et en crédite un autre. Comptes par client, livreur, dépôt, plateforme, cautions, et un compte d'attente pour les paiements en transit.
- **Solde retirable, gains en attente, commission due et fonds de sécurité sont calculés depuis le journal**, jamais modifiés à la main.
  - Solde retirable = gains des courses clôturées − commissions des courses en espèces.
  - Une course en `LITIGE` bloque son gain jusqu'à décision.
  - Le fonds de sécurité n'est jamais retirable depuis l'app ; il n'est rendu qu'au départ du livreur sans dette.
- **Idempotence** : chaque action sensible (créer une commande, valider une livraison, demander un retrait) porte une clé unique générée par l'app. Les notifications de l'agrégateur sont aussi dédoublonnées.
- **Réconciliation quotidienne** automatique : journal ↔ relevés de l'agrégateur ↔ clôtures des gérants. Tout écart crée une alerte admin.

### 5.2 Paiement client et retrait livreur

**Cycle de vie d'un paiement** (indépendant du statut de commande) : `DEMANDE` → `EN_ATTENTE_VALIDATION` (le client valide sur son téléphone) → `REUSSI` | `ECHOUE` | `EXPIRE` → éventuellement `REMBOURSE`. Délai d'expiration, notification de l'agrégateur, et vérification de secours par interrogation si la notification n'arrive pas.

**Écran de paiement client :**
- Aucun moyen de paiement présélectionné : Orange Money, MTN Mobile Money ou espèces.
- Champ numéro **prérempli avec le numéro du compte**, modifiable pour payer avec un autre numéro du même opérateur. Validation Zod du format camerounais (+237, 9 chiffres).
- Mobile Money : débit à la commande, remboursement automatique si annulation avant le retrait au dépôt.

**Retrait livreur :**
- Aucun opérateur présélectionné ; numéro prérempli, modifiable.
- Un autre numéro doit être **au nom du livreur** : vérification du titulaire avant l'envoi.
- Confirmation par code secret ; frais de retrait paramétrés.

**Choix de l'agrégateur (Campay, CinetPay, Notch Pay ou autre) — critères à vérifier avant signature :**
1. Encaissement Orange Money **et** MTN MoMo, avec notifications signées.
2. **Envois d'argent** (retraits) vers les deux opérateurs : frais, plafonds, délais.
3. **Vérification du nom du titulaire** d'un numéro. Sinon, la règle « autre numéro à votre nom » doit être revue.
4. Remboursements, relevés exportables pour la réconciliation, environnement de test.
5. Cadre réglementaire : encaisser pour le compte de dépôts et de livreurs, et détenir des cautions, doit être validé par un juriste.

### 5.3 GPS et temps réel sur mobile
- **Règle :** la notification push réveille l'app, puis l'app recharge l'état depuis le serveur. Socket.io ne sert que lorsque l'app est ouverte.
- **GPS livreur en arrière-plan** (`expo-location` + `expo-task-manager`) pendant une course uniquement, envoi toutes les 10 à 15 s ou tous les 30 m. Autorisations « localisation en continu » et service au premier plan Android à prévoir et à justifier lors de la publication sur les stores.
- Calcul de l'ETA limité (changement de statut + intervalle fixe) pour maîtriser le coût de l'API d'itinéraires.

### 5.4 QR, code de secours et alertes
- **QR dynamique** = jeton signé (HMAC) contenant commande + livreur + horodatage, **valable 30 s, utilisable une fois**. Le serveur vérifie la signature et la distance GPS client ↔ livreur (≤ 50 m).
- **Code de secours** à 6 chiffres envoyé au client par SMS à la commande ; le client le donne, le livreur le saisit. Nombre d'essais limité, puis blocage et alerte.
- **Alertes de course** : push en priorité haute avec canal et son dédiés sur Android, **repli par SMS** si la course n'est pas vue à temps.

---

## 6. Modèle de données (principales tables)

| Domaine | Tables |
| :--- | :--- |
| Comptes | `users` (un numéro unique, rôle), `sessions`, `otp_requests` |
| Client | `adresses` (point GPS + repère obligatoire), `favoris_livreurs`, `notations` |
| Livreur | `livreurs` (zone, statut, KYC), `kyc_documents` (URLs signées), `fonds_securite` |
| Réseau | `zones` (polygone PostGIS), `depots`, `stock_depot` (marque × format, disponible / épuisé), `tarifs` (zone, dépôt, marque, format, consigne, livraison, commission) |
| Commandes | `commandes` (marque, format, type initial et final, statut, montants entiers, `motif_exception`, `photo_vide_url`, `code_secours_hash`), `commande_transitions` |
| Argent | `paiements` (cycle de vie, opérateur, numéro utilisé), `comptes`, `ecritures` (partie double), `retraits`, `reconciliations` |
| Litiges & audit | `litiges` (motif, version du livreur, pièces, décision, montant saisi), `audit_log`, `idempotency_keys` |

---

## 7. Portail Admin — modules

Zones et polygones · dépôts et gérants · grille tarifaire · validation KYC · fonds de sécurité · **arbitrage des litiges** · **validation et blocage des retraits** · **journal comptable et réconciliation** · suivi des alertes d'escalade · historique de qui a fait quoi · tableau de bord des indicateurs du pilote (temps d'acceptation < 2 min, livraison < 35 min, taux de réachat, usage du livreur recommandé, réconciliation sans écart).

---

## 8. Intégrations tierces

- **Agrégateur Mobile Money** : voir les critères du §5.2.
- **Cartographie** : Google Maps Platform (cartes, itinéraires). Géocodage peu utile en quartier non adressé : le point GPS et le repère font foi. Surveiller le coût ; Mapbox ou un serveur d'itinéraires auto-hébergé restent des alternatives.
- **SMS** : OTP, code de secours, repli des alertes. Firebase Auth ou fournisseur local (Nexah, Avlyon…) — tester la délivrabilité réelle chez Orange et MTN avant de choisir.
- **Stockage** : Cloudflare R2 ou AWS S3, buckets privés, URLs signées à courte durée (CNI, photos de profil, photos du vide).

---

## 9. Monorepo

```text
gazexpress-monorepo/
├── apps/
│   ├── mobile-client/          # Expo — App Client
│   ├── mobile-partenaire/      # Expo — Livreur (téléphone) & Gérant (tablette)
│   ├── web-admin/              # Vite — Back-office
│   └── api-backend/            # NestJS + Socket.io + BullMQ
├── packages/
│   ├── shared-types/           # Types : commande, 12 statuts, paiement, utilisateur, zone
│   ├── validation/             # Schémas Zod partagés (téléphone +237, repère, montants)
│   ├── business-rules/         # Table des transitions, plafond de caution, calcul des frais et commissions
│   ├── ledger/                 # Écritures comptables et calcul des soldes (fonctions pures, testées)
│   └── design-tokens/          # Couleurs, rayons, espacements, polices → Tailwind
├── docker-compose.yml          # PostgreSQL + PostGIS + Redis
└── package.json
```

---

## 10. Qualité, sécurité et exploitation

- **Tests** : tests unitaires obligatoires sur la table des transitions, le plafond de caution et le journal comptable ; tests d'intégration sur l'acceptation simultanée d'une course et sur les notifications de paiement en double ; tests de bout en bout mobile (Maestro).
- **CI** : lint, types, tests et migrations vérifiés à chaque merge ; builds EAS sur les branches de release.
- **Mises à jour à distance** : EAS Update pour les correctifs JS uniquement ; tout changement natif passe par une nouvelle version sur les stores.
- **Données personnelles** : CNI, numéros et positions sont sensibles. Chiffrement au repos, accès admin journalisé, durée de conservation définie. Vérifier les obligations camerounaises sur la protection et l'hébergement des données avant de choisir l'hébergeur.
- **Hébergement V1** : Railway, Render ou VPS (Hetzner / DigitalOcean / Contabo) avec Docker, sauvegardes quotidiennes **testées par restauration**, Redis persistant pour les tâches BullMQ.
- **Monitoring** : Sentry (mobile + API), logs structurés, alertes sur les échecs de paiement, les escalades et les écarts de réconciliation.

---

## 11. Sprint 0

1. Initialiser le monorepo (Turborepo ou pnpm workspaces) avec Expo, NestJS et Vite.
2. Docker local : PostgreSQL + PostGIS + Redis.
3. `shared-types` + `validation` : les **12 statuts**, la table des transitions, les schémas Zod.
4. `ledger` : comptes, écritures et calcul des soldes, avec leurs tests.
5. `design-tokens` : reprise de la planche *Système de design* dans Tailwind, polices Sora et Inter.
6. Comptes Google Cloud (Maps) et **sandbox de l'agrégateur retenu**, après vérification des critères du §5.2.

---

## 12. Décisions encore ouvertes

| Sujet | Proposition actuelle | À trancher par |
| :--- | :--- | :--- |
| Agrégateur Mobile Money | Celui qui couvre encaissement + envois + vérification du titulaire | Produit + juridique |
| Caution versée à 50 % | Livreur limité au 6 kg tant que la caution n'est pas complète | Produit |
| Livraison du 35 kg | Hors plafond de la caution standard : livreur dédié ou caution renforcée | Produit |
| Frais de livraison et commission | 1 000 FCFA, 75 % livreur / 25 % plateforme | Produit + finance |
| Frais de retrait livreur | Selon le contrat avec l'agrégateur | Finance |
| Délais d'escalade | Valeurs du §4.3 | Opérations, après le pilote |
