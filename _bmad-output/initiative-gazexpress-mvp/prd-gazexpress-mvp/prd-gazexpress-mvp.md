---
title: "PRD — GazExpress MVP : pilote de livraison de gaz domestique"
template: prd
label: "Initiative PRD"
version: 1.4.0
status: final
created: "2026-12-02"
updated: "2026-12-02"
stakes: internal
sources:
  - docs/prd-v1.0.md
  - docs/architecture-technique-v1.1.md
  - docs/machine-a-etats.md
  - docs/diagramme-classes.md
  - README.md
  - apps/api-backend/src/db/schema.ts
  - packages/business-rules/src/transitions.ts
  - packages/business-rules/src/argent.ts
  - packages/shared-types/src/index.ts
  - apps/api-backend/src/auth (branche feat/auth-otp)
---

# PRD — GazExpress MVP : pilote de livraison de gaz domestique

## Table of Contents

- [Problem and users](#problem-and-users) — la galère, qui l'a, les quatre acteurs
- [OKRs](#okrs) — ce que le pilote doit prouver, en trois paliers, et la règle de succès
- [Scope and non-goals](#scope-and-non-goals) — dedans, plus tard, jamais, minimum lançable
- [Invariants](#invariants) — les règles qu'aucun epic ne peut casser
- [Shared nouns and seams](#shared-nouns-and-seams) — vocabulaire commun et systèmes externes
- [Journeys](#journeys) — les parcours de bout en bout
- [Epic map](#epic-map) — le découpage en epics, les dépendances et l'ordre
- [Deferred decisions and risks](#deferred-decisions-and-risks) — questions ouvertes et risques
- [Assumptions](#assumptions) — ce que ce document suppose sans que ce soit encore confirmé

## Problem and users

**Lecteurs et sources.** Le porteur du projet et les agents de code qui construisent les epics. Ce PRD remplace le [PRD v1.0](../../../docs/prd-v1.0.md) comme contrat de l'initiative. Il s'appuie sur l'[architecture v1.1](../../../docs/architecture-technique-v1.1.md), la [machine à états](../../../docs/machine-a-etats.md), le [diagramme de classes](../../../docs/diagramme-classes.md) et le code déjà écrit : monorepo, schéma de base, table des 12 statuts, règles d'argent et authentification OTP.

**Le problème.** Au Cameroun, recharger une bouteille de gaz domestique est une galère, vécue par le porteur du projet. Il faut porter la bouteille vide jusqu'à un dépôt, tomber parfois sur une rupture de la marque ou du format, repartir ailleurs, puis rentrer avec la pleine sur l'épaule ou payer une moto au hasard, sans garantie (A-1). Ceux qui la subissent le plus : les ménages sans véhicule, les personnes âgées, les familles qui tombent en panne au moment de cuisiner (A-1).

**Ce que c'est.** Une marketplace de proximité qui relie des clients, des dépôts de gaz partenaires et des livreurs indépendants, zone par zone, sans flotte ni stock propres. La plateforme apporte l'acquisition locale des clients, la mise en relation en temps réel, la traçabilité de chaque bouteille et la sécurité de l'argent.

**Pourquoi un pilote d'abord.** Prouver sur un seul quartier qu'on livre vite, sans perdre ni bouteille ni argent, que les clients reviennent et que chaque commande rapporte, avant d'ouvrir d'autres zones.

| Acteur | Son travail à accomplir |
| --- | --- |
| **Client** (ménage) | Recevoir une bouteille pleine et conforme, vite, à un prix connu d'avance, sans se déplacer. |
| **Livreur indépendant** | Gagner de l'argent avec sa moto quand il le veut, être payé sans délai ni litige injuste. |
| **Gérant de dépôt** | Vendre plus sans ralentir son comptoir, être payé à temps, ne jamais perdre une bouteille ni un franc. |
| **Admin plateforme** | Ouvrir une zone, fixer les prix, valider les livreurs, arbitrer les litiges, voir que la caisse tombe juste. |

**Hors cible du pilote.** Les professionnels gros consommateurs (restaurants, 35 kg en volume), cités dans le PRD v1.0 (A-2).

## OKRs

Toutes les cibles sont des propositions (A-3), calées sur les indicateurs du PRD v1.0 : acceptation en moins de 2 min, livraison en moins de 35 min, réconciliation à 100 %.

**Définitions communes.**
- Une commande est **validée** quand elle entre en `EN_ATTENTE_ATTRIBUTION` : paiement Mobile Money réussi, ou choix des espèces.
- Elle est **livrée** quand elle passe en `LIVREE_EN_ATTENTE_RETOUR`.

**Paliers.**
- **Passable :** seuil pour continuer.
- **Bon :** cible du pilote.
- **Excellent :** horizon qui oriente la conception.

**Lecture.** Les mesures se lisent sur les 4 dernières semaines d'un pilote d'au moins 13 semaines (OQ-10), sauf OKR-4 qui se lit par cohorte.

**O1 — Le client reçoit sa bouteille vite et sans mauvaise surprise.**

| Id | Mesure | Passable | Bon | Excellent | Mesure en production | Epics |
| --- | --- | --- | --- | --- | --- | --- |
| **OKR-1 — Délai de livraison** | Médiane de validée → livrée | ≤ 45 min | ≤ 35 min | ≤ 25 min | `commande_transitions`, chaque semaine | E05 |
| **OKR-2 — Délai d'acceptation** | Médiane de validée → `ASSIGNEE_LIVREUR`, et 90e centile aux heures de pointe | ≤ 3 min (p90 ≤ 10 min) | ≤ 2 min (p90 ≤ 6 min) | ≤ 1 min (p90 ≤ 3 min) | `commande_transitions`, chaque semaine | E04, E05 |
| **OKR-3 — Commandes livrées** | Commandes livrées ÷ commandes validées, annulations comprises | ≥ 85 % | ≥ 92 % | ≥ 97 % | `commande_transitions`, chaque semaine | E02, E03, E05 |

**O2 — Les clients reviennent, et le modèle tient économiquement.**

| Id | Mesure | Passable | Bon | Excellent | Mesure en production | Epics |
| --- | --- | --- | --- | --- | --- | --- |
| **OKR-4 — Réachat** | Clients livrés une première fois dans les semaines 1 à 8, qui commandent de nouveau dans les 60 jours | ≥ 30 % | ≥ 50 % | ≥ 70 % | commandes par client, à la fin du pilote | E03, E10 |
| **OKR-5 — Livreur recommandé** | Réachats dont l'offre exclusive est allée au favori et qu'il a acceptée ÷ réachats d'une adresse ayant un favori | ≥ 20 % | ≥ 40 % | ≥ 60 % | journal des offres de course, chaque mois | E05, E10 |
| **OKR-6 — Marge par commande** | Commission plateforme − frais d'agrégateur − SMS, par commande livrée | ≥ 0 FCFA | ≥ 100 FCFA | ≥ 200 FCFA | journal + relevés de l'agrégateur + facture SMS, chaque mois | E02, E07, E08 |
| **OKR-7 — Volume** | Commandes livrées par semaine, fin de pilote | ≥ 50 | ≥ 150 | ≥ 400 | `commande_transitions`, chaque semaine | toutes |

**O3 — Zéro perte : chaque bouteille et chaque franc sont tracés.**

| Id | Mesure | Passable | Bon | Excellent | Mesure en production | Epics |
| --- | --- | --- | --- | --- | --- | --- |
| **OKR-8 — Caisse juste** | Jours où le journal, les relevés de l'agrégateur et les clôtures des gérants concordent sans écart | ≥ 95 % | 100 % | 100 %, rapprochement sans action manuelle | réconciliation quotidienne | E06, E07, E08 |
| **OKR-9 — Pertes** | Commandes finies en `CLOTUREE_AVEC_SAISIE`, ou dont la perte dépasse la caution saisie | ≤ 1 % | ≤ 0,3 % | 0 | statuts finaux et litiges, chaque mois | E04, E05, E06, E09 |

**Aujourd'hui :** zéro commande ; avec les tarifs de départ, OKR-6 est probablement négatif en Mobile Money (voir OQ-5).

**Règle de succès du pilote (A-4).**
- **Réussi :** OKR-1, OKR-3, OKR-8 et OKR-9 au moins au niveau Bon, OKR-6 au moins Passable, et aucun autre OKR sous Passable.
- **À reprendre :** sinon, on corrige avant d'ouvrir une nouvelle zone.

**Contre-indicateurs**
- **Gain hebdomadaire par livreur actif** et **rétention des livreurs à 4 semaines** : gardent OKR-6 et OKR-7 honnêtes (pas de marge ni de volume obtenus en épuisant des livreurs qui partent).
- **Taux d'annulation par le client** : garde OKR-1 et OKR-2 honnêtes.
- **Note moyenne des livraisons** : garde OKR-7 honnête.
- **Annulations pour rupture au dépôt** : gardent OKR-3 honnête (le stock affiché doit être vrai).

## Scope and non-goals

**Dedans, pour le pilote**
- Une zone pilote, 1 à 2 dépôts partenaires, 5 à 8 livreurs avec caution validée.
- Formats 6 kg et 12,5 kg, en échange ou avec consigne (A-5).
- **App client :** commande, adresse GPS avec repère obligatoire, paiement en espèces puis en Mobile Money, suivi, contrôle de la bouteille, validation par QR ou code de secours, notation et livreur recommandé.
- **App partenaire :**
  - livreur : disponibilité, courses, QR, solde visible ;
  - gérant : stock, sorties, retours, encaissements.
- **Admin web :** zones, dépôts, tarifs, KYC, cautions, litiges, réconciliation, indicateurs du pilote.
- **Socle :** les 12 statuts, les délais et escalades automatiques, le journal en partie double.
- **Acquisition locale :** flyers, QR de téléchargement, partenariats de quartier. Opération terrain menée par le porteur ; aucun epic de code.

**Minimum lançable** (A-6). Le pilote peut ouvrir en espèces seulement avec E01 à E07 et E09. E08 (Mobile Money) s'ajoute dès que l'agrégateur est signé (OQ-2).

**Plus tard** (A-7)

| Élément | Pourquoi attendre | Ce qui le ferait entrer |
| --- | --- | --- |
| Retraits automatiques des livreurs (E11) | L'agrégateur doit d'abord prouver ses envois d'argent et sa vérification du titulaire ; pendant le pilote, l'admin paie à la main. | Agrégateur signé avec envois et vérification (OQ-2, OQ-8). |
| Format 35 kg | Dépasse le plafond de la caution standard. | Caution renforcée ou livreur dédié (OQ-6). |
| Caution versée à 50 % | Complique le plafond et le journal. | Difficulté réelle à recruter des livreurs. |
| Carte du livreur en direct | Les statuts poussés suffisent au suivi. | Réclamations sur le manque de visibilité pendant le trajet. |
| Clients professionnels | Autres volumes, autres prix. | Demande observée pendant le pilote. |
| Plusieurs zones | Le pilote doit d'abord réussir. | Règle de succès atteinte. |

**Jamais**
- Posséder une flotte, un stock de bouteilles, ou vendre du gaz pour son propre compte.
- Livrer autre chose que du gaz domestique en bouteille.
- Vendre le gaz au-dessus du prix homologué.

**Point de départ.** Aucun utilisateur pour l'instant, mais du code existe. Le PRD v1.0 décrivait 7 statuts ; le contrat est désormais la table des 12 dans `packages/business-rules`.

**Ambition.** Onze epics pour un pilote, c'est beaucoup si une personne construit seule (OQ-1). Repousser E11 et ouvrir en espèces d'abord réduit le chemin critique à E01–E07 et E09.

## Invariants

Chacun passe ou échoue, sans palier. INV-1, INV-3, INV-4 et INV-6 sont déjà appliqués dans le code ou l'architecture ; les autres sont proposés (A-8).

- **INV-1 — Pas de sortie sans gérant :** aucune bouteille pleine ne quitte un dépôt sans la validation explicite du gérant dans son interface.
- **INV-2 — Plafond de caution :** à l'acceptation d'une course, la valeur en jeu ne dépasse jamais le fonds de sécurité disponible du livreur. Cette valeur couvre la bouteille confiée et les espèces à reverser ; son mode de calcul est fixé par OQ-11.
  - Une seule commande active par livreur. Une commande reste active jusqu'à un statut final, `LITIGE` compris.
  - Seule une clôture par le gérant, une décision de l'admin ou l'annulation de la commande rend le livreur `LIBRE`.
- **INV-3 — Transitions contrôlées :** tout changement de statut d'une commande passe par la table partagée des transitions et laisse une trace (acteur, horodatage, position, motif).
- **INV-4 — Argent exact :**
  - Montants en entiers FCFA, chaque mouvement écrit en partie double.
  - Soldes, gains en attente, commissions dues et cautions toujours calculés depuis le journal, jamais modifiés à la main.
  - Aucune action ni notification de paiement comptée deux fois.
- **INV-5 — Preuve de livraison :** une commande n'est livrée que sur l'une de ces deux preuves :
  - le scan d'un QR signé, valable 30 s, à usage unique, à 50 m au plus entre client et livreur ;
  - le code de secours à 6 chiffres envoyé au client, avec un nombre d'essais limité, suivi d'un blocage et d'une alerte.
- **INV-6 — Un numéro, un rôle :** un numéro de téléphone correspond à un seul compte et un seul rôle, et chaque action est permise selon ce rôle.
- **INV-7 — Données personnelles protégées :**
  - Pièces d'identité, numéros et positions sont chiffrés au repos (disques et sauvegardes), et chaque accès admin est journalisé.
  - La position d'un livreur n'est collectée que lorsqu'il est `LIBRE` ou en course, jamais `HORS_LIGNE`.
- **INV-8 — Bouteille refusée non facturée :** le client ne paie jamais une bouteille qu'il refuse pour un défaut de sécurité (scellé, odeur, fuite) ; s'il a payé en Mobile Money, il est remboursé intégralement.
- **INV-9 — Décisions d'argent motivées :** toute saisie de caution, tout arbitrage de litige et tout blocage de compte porte un motif et un auteur, et reste consultable.
- **INV-10 — Tarifs paramétrés :** prix, consignes, frais et commissions se règlent par zone et par dépôt, jamais dans le code.
- **INV-11 — Prix figé et plafonné :** le prix affiché à la commande est celui payé, et le prix du gaz ne dépasse jamais le prix homologué du format.

## Shared nouns and seams

Toutes les fiches vivent dans la base PostgreSQL de l'API. Les états suivent `packages/shared-types`.

| Nom | Ce que c'est | États principaux | Epics |
| --- | --- | --- | --- |
| **Commande** | Une bouteille d'une marque et d'un format, à livrer à une adresse | 12 statuts, voir la [machine à états](../../../docs/machine-a-etats.md) ; l'avant-paiement est à trancher (OQ-12) | E03, E05, E06, E07, E08, E09, E10 |
| **Utilisateur** | Un numéro de téléphone, un rôle | actif / désactivé | toutes |
| **Livreur** | Un utilisateur qui livre, rattaché à une zone | `LIBRE`, `OCCUPE`, `HORS_LIGNE`, `BLOQUE` ; KYC `EN_ATTENTE`, `VALIDE`, `REJETE` | E04, E05, E09, E11 |
| **Fonds de sécurité** | La caution du livreur, qui plafonne ce qu'il détient ; versements, saisies et remboursements sont des écritures du journal | montant requis, solde calculé depuis le journal | E04, E05, E07, E09 |
| **Zone** | Un polygone géographique avec ses dépôts et ses prix | active / inactive | E02, E03, E05 |
| **Dépôt** | Un point de vente partenaire, tenu par un gérant | actif / inactif ; horaires (OQ-15) | E02, E05, E06 |
| **Stock dépôt** | Disponibilité d'une marque et d'un format dans un dépôt | disponible / épuisé | E02, E03, E05 |
| **Tarif** | Prix du gaz, consigne, frais de livraison, commission sur les frais de livraison | par zone, surchargé par dépôt | E02, E03, E07 |
| **Adresse** | Un point GPS et un repère visuel obligatoire | — | E03, E05, E10 |
| **Offre de course** | La proposition d'une commande à un livreur (favori ou diffusion) et sa réponse | proposée, acceptée, refusée, expirée | E05, E10 |
| **Paiement** | Un encaissement Mobile Money | `DEMANDE`, `EN_ATTENTE_VALIDATION`, `REUSSI`, `ECHOUE`, `EXPIRE`, `REMBOURSE` | E03, E08 |
| **Compte** | Un compte du journal | `CLIENT`, `LIVREUR`, `DEPOT`, `PLATEFORME`, `CAUTIONS`, `ATTENTE_PAIEMENTS`, `EXTERNE` | E07, E08, E11 |
| **Écriture** | Un mouvement d'argent d'un compte vers un autre | — | E06, E07, E08, E09, E11 |
| **Reversement** | Le paiement au dépôt du gaz encaissé pour lui | modalités à trancher (OQ-13) | E07, E08 |
| **Retrait** | L'envoi des gains d'un livreur vers son Mobile Money | `DEMANDE`, `VERIFICATION_TITULAIRE`, `EN_COURS`, `REUSSI`, `ECHOUE`, `REJETE` | E11 |
| **Litige** | Un désaccord sur une commande, tranché par l'admin | ouvert, tranché | E06, E09 |
| **Favori** | Le livreur recommandé pour une adresse | actif / inactif | E05, E10 |

```mermaid
erDiagram
  ZONE ||--o{ DEPOT : contient
  ZONE ||--o{ TARIF : fixe
  DEPOT ||--o{ STOCK_DEPOT : propose
  CLIENT ||--o{ ADRESSE : possede
  ADRESSE ||--o| FAVORI : recommande
  FAVORI }o--|| LIVREUR : designe
  LIVREUR ||--|| FONDS_SECURITE : garantit
  CLIENT ||--o{ COMMANDE : passe
  COMMANDE ||--o{ OFFRE_COURSE : propose
  OFFRE_COURSE }o--|| LIVREUR : "faite a"
  COMMANDE }o--|| DEPOT : "servie par"
  COMMANDE }o--o| LIVREUR : "livree par"
  COMMANDE ||--o{ PAIEMENT : "reglee par"
  COMMANDE ||--o| LITIGE : "peut ouvrir"
  PAIEMENT ||--o{ ECRITURE : genere
  ECRITURE }o--|| COMPTE : "debite ou credite"
```

**Coutures avec l'extérieur**

| Système | Ce qui passe | Qui tient l'autre côté |
| --- | --- | --- |
| Agrégateur Mobile Money (à choisir) | Encaissements, remboursements, notifications signées, reversements et envois | L'agrégateur (OQ-2) |
| Fournisseur SMS (à choisir) | Codes de connexion, codes de secours, alertes de repli | Le fournisseur (OQ-4) |
| Google Maps Platform | Cartes, itinéraires, temps de trajet estimés | Google |
| FCM / APNs | Notifications push des courses | Google, Apple |
| Stockage objet (R2 ou S3) | Pièces d'identité, photos | Cloudflare ou AWS |
| Play Store / App Store | Publication des deux apps, autorisations de localisation | Google, Apple |

```mermaid
flowchart LR
  API[API GazExpress]
  MM[Agrégateur Mobile Money]
  SMS[Fournisseur SMS]
  MAPS[Google Maps]
  PUSH[FCM / APNs]
  S3[Stockage objet]
  API -- encaissements, reversements, envois --> MM
  MM -- notifications signées, relevés --> API
  API -- codes, alertes --> SMS
  API -- itinéraires, ETA --> MAPS
  API -- alertes de course --> PUSH
  API -- pièces KYC, photos --> S3
```

## Journeys

Personnes fictives (A-9).

**UJ-1 — Aïcha commande une recharge.**
1. Aïcha tombe en panne de gaz en fin de journée. Elle choisit Tradex 12,5 kg en échange, confirme son adresse et son repère, et paie en espèces (E03) ou par Orange Money (E08).
2. Un livreur accepte et passe au dépôt, où le gérant valide la sortie de la pleine (E05).
3. Le livreur arrive. Aïcha contrôle la bouteille, puis scanne le QR du livreur (E05).
4. Elle note la livraison et recommande le livreur (E10).
5. Le livreur rapporte le vide et les espèces au dépôt, et le gérant clôture (E06). Les gains et les commissions s'écrivent au journal (E07).

```mermaid
flowchart LR
  A[Cliente commande<br/>E03] --> B{Paiement}
  B -- espèces --> C[Offre au favori puis aux plus proches<br/>E05]
  B -- Mobile Money<br/>E08 --> C
  C --> D[Sortie validée au dépôt<br/>E05]
  D --> E[Contrôle et scan du QR<br/>E05]
  E --> F[Note et recommande<br/>E10]
  E --> G[Vide et espèces rendus, clôture<br/>E06]
  G --> H[Gains et commissions au journal<br/>E07]
```

**UJ-2 — Paul devient livreur et fait sa journée.**
1. Paul s'inscrit dans l'app partenaire, envoie sa pièce d'identité et verse sa caution (E04).
2. Une fois validé, il passe disponible et accepte des courses dans la limite de sa caution (E05).
3. Il rapporte vides et espèces au dépôt (E06).
4. Il suit son solde ; pendant le pilote, l'admin lui verse ses gains (E07, OQ-8).

**UJ-3 — Mme Ngo tient son comptoir.**
1. La gérante marque les formats épuisés (E02).
2. Elle valide en un geste la sortie des pleines (E05).
3. Elle réceptionne vides et espèces, puis clôture (E06).
4. Le soir, elle voit le total vendu et encaissé. Elle est payée pour le gaz vendu en Mobile Money selon OQ-13.

**UJ-4 — Une livraison qui échoue.**
1. Le client est absent après 10 minutes et deux appels. Le livreur déclare l'échec (E05).
2. Il rapporte la pleine, et le gérant clôture sans vente (E06).
3. Si la pleine ne revient pas sous 3 heures, un litige s'ouvre. L'admin tranche, jusqu'à saisir la caution au profit du dépôt (E09).

**UJ-5 — L'admin ouvre la zone pilote.**
1. Il trace la zone, enregistre les dépôts et leurs gérants, et fixe les tarifs (E02).
2. Il valide les dossiers des livreurs (E04).
3. Chaque jour, il suit la réconciliation, les alertes et les indicateurs du pilote (E07, E09).

## Epic map

Proposition (A-10). Les dépendances ci-dessous sont **bloquantes** : un epic n'utilise que ce qui existe déjà.

**Ordre :** E01 → E02 → E03 → E04 → E05 → E06 → E07 → E09 → E08 → E10, puis E11 plus tard.

```mermaid
flowchart LR
  E01[E01 Comptes] --> E02[E02 Réseau et tarifs]
  E01 --> E04[E04 Livreurs]
  E02 --> E03[E03 Commande]
  E03 --> E05[E05 Course]
  E04 --> E05
  E05 --> E06[E06 Retour et clôture]
  E06 --> E07[E07 Journal et espèces]
  E07 --> E09[E09 Supervision]
  E07 --> E08[E08 Mobile Money]
  E05 --> E10[E10 Fidélité]
  E08 --> E11[E11 Retraits]
```

### E01 — Comptes et accès
Connexion par code SMS, sessions, rôles, et protection de toutes les routes, pour les quatre acteurs. **Fait** quand un utilisateur de chaque rôle se connecte et ne peut faire que ce que son rôle permet. Soutient tous les OKRs. Ne dépend de rien. *Code écrit et testé sur `feat/auth-otp`, à fusionner ; l'envoi réel des SMS attend OQ-4.*

### E02 — Réseau, stock et tarifs
L'admin crée la zone, les dépôts, les comptes gérants et la grille tarifaire ; le gérant tient son stock dans l'app partenaire. **Fait** quand une zone pilote complète est configurée sans toucher au code. Fait bouger OKR-3, OKR-6. A besoin d'E01.
Saved for this epic:
- Gaz 12,5 kg = 6 500 FCFA, 6 kg = 3 500 FCFA (prix homologués) ; consigne 12,5 kg = 17 660 FCFA.
- Livraison 1 000 FCFA, 75 % livreur / 25 % plateforme, à confirmer (OQ-5).
- Activation et désactivation rapide des marques et formats en stock.

### E03 — Commande client
Le client choisit marque, format, échange ou consigne, adresse et repère. Il voit le prix total figé, commande en espèces, suit les statuts et peut annuler. **Fait** quand une commande en espèces est créée au bon prix, entre en `EN_ATTENTE_ATTRIBUTION` et reste visible jusqu'à son statut final. Fait bouger OKR-3, OKR-4. A besoin d'E02. Le paiement Mobile Money s'ajoute avec E08.
Saved for this epic:
- Prix total = gaz + livraison + consigne si première bouteille.
- Repère visuel textuel obligatoire (« Portail noir après la pharmacie »).
- Indicateur de disponibilité du livreur favori.
- Bouton d'appel direct au livreur, notamment s'il tarde.
- Frais d'annulation après acceptation : le code retient 30 % des frais de livraison, à confirmer (OQ-14).

### E04 — Inscription des livreurs
Le livreur s'inscrit, envoie son KYC et verse son fonds de sécurité ; l'admin valide ou refuse ; le livreur pilote sa disponibilité. **Fait** quand un livreur validé et cautionné peut passer disponible, et pas avant. Fait bouger OKR-2, OKR-9. A besoin d'E01.
Saved for this epic:
- Caution de 25 000 à 30 000 FCFA (montant fixé par OQ-11) ; option 50 % à l'inscription, plus tard.
- Mode de versement de la caution pendant le pilote : espèces à l'admin ou Mobile Money (A-11).
- Caution remboursable au départ du livreur, s'il n'a aucune dette en bouteille ni en argent.
- Jauge du fonds de sécurité et des gains cumulés.

### E05 — Attribution, course et sortie au dépôt
De la commande validée à la livraison prouvée :
- l'offre au livreur favori pendant 40 s, s'il existe, puis la diffusion aux livreurs libres les plus proches ;
- l'acceptation sous plafond de caution ;
- la sortie de la pleine validée par le gérant ;
- le GPS pendant la course et la preuve par QR ou code de secours ;
- les délais, escalades et alertes push.

**Fait** quand une commande va de l'attente à la livraison sans intervention manuelle. Fait bouger OKR-1, OKR-2, OKR-3, OKR-5, OKR-9. A besoin d'E03 et E04. Fonctionne sans E10 : sans favori, on diffuse directement.
Saved for this epic:
- Journaliser chaque offre de course (à qui, favori ou diffusion, réponse) pour mesurer OKR-5.
- Le calcul actuel du plafond (`argent.ts`) refuse toute 12,5 kg payée en espèces avec une caution de 25 000 FCFA (OQ-11).
- Alerte sonore de nouvelle course ; badge « Client fidèle » si la commande vient d'une recommandation.
- Écran QR plein écran ; rappel de la bouteille vide et du montant à remettre au gérant.
- Le client fait sa vérification (capsule scellée, joint, aucune odeur) avant de scanner.
- Client absent après 10 min et 2 appels.

### E06 — Retour au dépôt et clôture
Le gérant réceptionne vides et espèces et clôture ; il récupère les pleines non livrées et clôture sans vente. Un écart ouvre un litige. **Fait** quand chaque bouteille sortie revient, en vide ou en pleine, ou part en litige. Fait bouger OKR-8, OKR-9. A besoin d'E05.
Saved for this epic:
- Une action en 1 à 2 clics au plus, pour ne pas ralentir le commerce.
- Validation double au retour : bouteille vide reçue et espèces encaissées.
- Contrôle que le vide est de la même marque et du même format.
- Un écart signalé fait passer la commande en `LITIGE` et le livreur en `BLOQUE`.
- Pour une consigne, aucun vide à ramener : le gérant valide seulement la caisse ; la clôture automatique en Mobile Money est à confirmer (A-12).
- Historique journalier : bouteilles vendues et total encaissé.

### E07 — Journal, espèces et réconciliation
Les écritures en partie double de chaque course : gaz dû au dépôt, gain du livreur, commission, caution. Puis le flux espèces et la réconciliation quotidienne entre journal et clôtures des gérants. **Fait** quand chaque franc d'une journée en espèces se retrouve dans le journal et chez les gérants. Fait bouger OKR-6, OKR-8. A besoin d'E06.
Saved for this epic:
- Espèces : le livreur remet le prix du gaz au gérant ; la commission plateforme est débitée de son solde, qui peut devenir négatif.
- Solde retirable = gains des courses clôturées − commissions des courses en espèces ; une course en litige bloque son gain ; la caution n'est jamais retirable.
- Pendant le pilote, l'admin enregistre les gains versés à la main (OQ-8).

### E08 — Paiement Mobile Money
L'encaissement Orange Money et MTN MoMo, le remboursement automatique, les reversements aux dépôts, et le rapprochement avec les relevés de l'agrégateur. **Fait** quand une commande payée par Mobile Money est encaissée, remboursée si annulée avant la sortie, et que le dépôt est payé. Fait bouger OKR-6, OKR-8. A besoin d'E07 et de l'agrégateur (OQ-2).
Saved for this epic:
- Aucun moyen de paiement présélectionné ; numéro prérempli avec celui du compte, modifiable.
- Remboursement automatique si annulation avant le retrait au dépôt, et pour une bouteille refusée (INV-8).
- Reversement au dépôt du prix du gaz, selon OQ-13.

### E09 — Supervision admin
Le poste de contrôle de l'admin :
- les alertes d'escalade ;
- l'arbitrage des litiges, avec saisie de caution au profit du dépôt ou décision en faveur du livreur, et levée du blocage ;
- l'audit des actions ;
- le tableau des OKRs du pilote.

**Fait** quand chaque litige ouvert pendant le pilote est tranché avec un motif et que chaque OKR s'affiche. Fait bouger OKR-9 ; affiche tous les OKRs. A besoin d'E07.

### E10 — Fidélité
Le client note sa livraison et recommande son livreur pour cette adresse ; le favori reçoit en premier la commande suivante. **Fait** quand une deuxième commande d'une adresse part d'abord vers son livreur recommandé. Fait bouger OKR-4, OKR-5. A besoin d'E05.

### E11 — Retraits livreur (plus tard)
Le livreur retire ses gains vers Orange Money ou MTN. **Fait** quand un livreur retire son solde sans intervention de l'admin. Fait bouger la rétention des livreurs. A besoin d'E08 et d'un agrégateur capable d'envoyer de l'argent.
Saved for this epic:
- Un autre numéro doit être au nom du livreur ; confirmation par code secret ; frais de retrait paramétrés selon le contrat de l'agrégateur.

**Premier epic : E02.** Commande, course et comptoir ont tous besoin d'une zone, de dépôts et de prix, et il est petit. **Le chemin critique n'est pas E02 mais OQ-2, OQ-3, OQ-5 et OQ-11**, à lancer dès maintenant. **Le plus incertain : E08**, qui dépend d'un agrégateur pas encore choisi.

## Deferred decisions and risks

| Id | Décision ou question | Qui tranche | Pour quand |
| --- | --- | --- | --- |
| **OQ-1 — Pilote concret** | Ville, quartier, équipe qui construit, date de lancement | Porteur du projet | Avant E02 |
| **OQ-2 — Agrégateur Mobile Money** | Campay, CinetPay, Notch Pay ou autre : encaissement, reversements, envois, vérification du titulaire, frais réels | Porteur du projet, avec un juriste | Avant E08 |
| **OQ-3 — Cadre réglementaire** | À vérifier : encaissement pour le compte de tiers, détention de cautions, agrément de distribution du GPL, transport de bouteilles à moto, TVA sur commission, protection et hébergement des données au Cameroun | Porteur du projet, avec un juriste | Avant E04 et E08 |
| **OQ-4 — Fournisseur SMS** | Délivrabilité réelle chez Orange et MTN, coût par SMS | Porteur du projet | Avant le lancement |
| **OQ-5 — Économie de la commande** | Les frais Mobile Money portent sur tout le panier ; avec 250 FCFA de commission, la marge est probablement négative. Leviers : encaisser seulement les frais de livraison (gaz payé au dépôt), frais de service, commission dépôt, minimum de commande, hausse des frais de livraison | Porteur du projet | Avant E02 (tarifs) |
| **OQ-6 — Format 35 kg** | Caution renforcée, livreur dédié ou hors pilote | Porteur du projet | Avant d'ouvrir le 35 kg |
| **OQ-7 — Assurance** | Responsabilité en cas d'accident lié au gaz pendant ou après une livraison ; assurance et permis des livreurs | Porteur du projet, avec un assureur | Avant le lancement |
| **OQ-8 — Gains des livreurs pendant le pilote** | Versement manuel par l'admin (rythme, canal) ou retraits automatiques (E11) | Porteur du projet | Avant E07 |
| **OQ-9 — Délais d'escalade** | Ajuster les valeurs de l'architecture §4.3 après observation | Porteur du projet | Après 4 semaines de pilote |
| **OQ-10 — Durée du pilote** | Au moins 13 semaines pour lire OKR-4 ; date de fin | Porteur du projet | Avant le lancement |
| **OQ-11 — Caution et plafond** | Le plafond additionne la bouteille confiée (24 160 FCFA en 12,5 kg) et les espèces à reverser : une caution de 25 000 FCFA bloque toute 12,5 kg en espèces. Options : caution plus haute, plafond sur la plus grande des deux valeurs, consigne en Mobile Money seulement | Porteur du projet | Avant E04 et E05 |
| **OQ-12 — Commande avant paiement** | La machine à états démarre au paiement réussi, mais un paiement est rattaché à une commande : où vit une commande dont le Mobile Money est en attente, échoue ou expire ? | E08, avec E03 | Avant E08 |
| **OQ-13 — Paiement des dépôts** | Quand et comment le dépôt reçoit le prix du gaz encaissé en Mobile Money, et qui paie les frais de reversement | Porteur du projet, avec les dépôts | Avant E08 |
| **OQ-14 — Frais d'annulation** | Garder la retenue de 30 % des frais de livraison après acceptation (présente dans le code, absente des documents) ? | Porteur du projet | Avant E03 |
| **OQ-15 — Horaires des dépôts** | Commandes hors des heures d'ouverture : refusées, ou différées ? | Porteur du projet | Avant E03 |

**Risques**

| Risque | Ce qui est fait |
| --- | --- |
| **Marge négative** : les frais Mobile Money sur le prix du gaz dépassent la commission. | OKR-6 le mesure dès la première commande ; ouverture en espèces ; OQ-5. |
| **Plafond de caution bloquant** : les commandes les plus courantes refusées. | OQ-11 à trancher avant E04 et E05. |
| **Dépôt mal payé** : un dépôt sans reversement clair quitte le partenariat. | OQ-13 ; le pilote ouvre en espèces, où le gérant encaisse lui-même. |
| **Pas assez de livreurs** : 5 à 8 livreurs doivent verser une caution avant de gagner quoi que ce soit, puis gagner assez. | Contre-indicateurs de gain et de rétention ; caution à 50 % en réserve. |
| **Pointe de demande** : le soir, trop peu de livreurs pour accepter vite. | OKR-2 suit le 90e centile en pointe ; recruter selon ce qu'on observe. |
| **Le gérant décroche** : s'il ne valide pas vite, les courses bloquent. | Escalade à 10 min (E05) ; interface en 1 à 2 gestes (E06). |
| **Connectivité faible** : commandes ou validations perdues en route. | Idempotence et rechargement après coupure (INV-4) ; code de secours (INV-5). |
| **Fraude livreur** : fuite avec une bouteille ou des espèces. | Plafond de caution (INV-2), sortie validée (INV-1), blocage sur écart (E06), saisie motivée (INV-9). |
| **Pénurie de GPL ou rupture au dépôt** | Stock disponible / épuisé (E02) ; annulations pour rupture suivies. |
| **Accident lié au gaz** : responsabilité de la plateforme. | Contrôle de la bouteille par le client avant validation ; OQ-7. |

## Assumptions

Le porteur du projet a validé ce document « tel quel », en mode rapide, sans confirmer chacun des points suivants un par un.

- **A-1 — Détail de la galère :** trajet, ruptures, portage, méfiance envers un livreur inconnu ; et qui en souffre le plus. *Problem and users.*
- **A-2 — Professionnels hors cible.** *Problem and users, Scope.*
- **A-3 — Toutes les cibles chiffrées** d'OKR-1 à OKR-9 et des contre-indicateurs. *OKRs.*
- **A-4 — Règle de succès du pilote.** *OKRs.*
- **A-5 — Formats 6 et 12,5 kg seulement** pour le pilote. *Scope.*
- **A-6 — Minimum lançable en espèces** avec E01–E07 et E09. *Scope, Epic map.*
- **A-7 — Liste du « plus tard »**, dont E11. *Scope.*
- **A-8 — Invariants INV-2, INV-5, INV-7, INV-8, INV-9, INV-10, INV-11** tels que formulés. *Invariants.*
- **A-9 — Personnes des parcours**, fictives. *Journeys.*
- **A-10 — Découpage en 11 epics, dépendances et ordre**, E02 en premier. *Epic map.*
- **A-11 — Versement de la caution** en espèces à l'admin ou par Mobile Money pendant le pilote. *E04.*
- **A-12 — Clôture automatique d'une consigne payée en Mobile Money** (machine à états) plutôt que validation de caisse par le gérant (PRD v1.0). *E06.*
