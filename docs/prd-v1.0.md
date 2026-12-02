# Product Requirements Document (PRD) — Plateforme de Livraison de Gaz à Domicile

**Version :** 1.0 (MVP Opérationnel)  
**Modèle Opérationnel :** Marketplace Logistique de Proximité (*Asset-Light* / Partenariats Dépôts & Livreurs Indépendants)  
**Devise de référence :** FCFA  

---

## 1. Vision & Modèle Opérationnel

### 1.1 Principe Fondamental
La plateforme met en relation des **clients** (ménages et professionnels), des **dépôts de gaz partenaires** (stations-service, points de vente agréés) et des **livreurs indépendants à la demande**, organisés par **zones géographiques**.

* **Zéro flotte propre :** Les livreurs utilisent leurs propres moyens de déplacement (motos, tricycles, etc.), gèrent librement leur disponibilité et assurent leur propre entretien/carburant.
* **Zéro stock immobilisé :** Les dépôts partenaires conservent la propriété et le stockage physique des bouteilles pleines et vides.
* **Cœur de valeur de la plateforme :** Acquisition client (marketing local de zone), mise en relation intelligente en temps réel, traçabilité par QR Code et sécurisation financière des échanges.

### 1.2 Les Acteurs du Système
1. **Le Client :** Commande une recharge ou une consigne, suit sa commande en temps réel, contrôle la bouteille à réception, valide la livraison via QR Code, note et recommande son livreur favori.
2. **Le Livreur Indépendant :** Active ou désactive sa disponibilité librement (`LIBRE` / `HORS_LIGNE`), accepte les courses de proximité, récupère la bouteille au dépôt, livre, fait scanner son QR Code et restitue la bouteille vide au dépôt.
3. **Le Gérant de Dépôt (Point de Gestion de Zone) :** Partenaire commercial qui fournit le gaz. Il valide physiquement la remise de la bouteille pleine au livreur et clôture la course au retour après réception de la bouteille vide et réconciliation financière.
4. **Super Admin (Plateforme) :** Configure les zones, les dépôts partenaires, les grilles tarifaires (produits, consignes, frais de livraison), valide les dossiers KYC des livreurs et supervise les litiges.

---

## 2. Sécurité Financière & Gestion du Risque (Fonds de Sécurité)

Puisque les livreurs sont indépendants et manipulent un actif de valeur (bouteille consignée + gaz + espèces éventuelles), le système applique une **couverture mathématique du risque**.

### 2.1 Fonds de Sécurité (Caution Unique à l'Inscription)
* **Mécanisme :** Avant l'activation de son compte, le livreur verse un **Fonds de Sécurité unique** (caution remboursable s'il quitte la plateforme sans dette matière ni financière).
* **Calibrage :** Dimensionné pour couvrir la valeur maximale d'une bouteille pleine consignée (ex. : `25 000 FCFA` à `30 000 FCFA` pour couvrir une bouteille de 12,5 kg + gaz).
* **Option d'onboarding souple :** Possibilité de verser 50 % à l'inscription et de constituer les 50 % restants par retenue automatique sur les premières courses.

### 2.2 Plafond Dynamique d'Engagement
* La valeur totale des actifs détenus simultanément par un livreur (`Valeur Bouteille(s) en transit + Cash à reverser`) ne doit **jamais dépasser** le montant de son **Fonds de Sécurité disponible**.
* **Règle MVP :** Avec une caution standard (`25 000 FCFA`), un livreur est limité à **1 seule commande active à la fois**. Il doit impérativement clôturer son retour au dépôt avant d'être éligible à une nouvelle course.
* **En cas de fuite ou non-restitution :** Le Fonds de Sécurité du livreur est immédiatement saisi pour indemniser intégralement le Gérant de dépôt partenaire.

---

## 3. Cycle de Vie de la Commande (Machine à 7 États)

Chaque commande suit une séquence stricte et irréversible :

| Étape | Statut | Déclencheur / Action | Impact Stock & Financier |
| :--- | :--- | :--- | :--- |
| **1** | `EN_ATTENTE_ATTRIBUTION` | Le client valide sa commande. Recherche du livreur favori disponible, sinon diffusion aux livreurs libres les plus proches dans la zone. | Réservation virtuelle au dépôt de zone. |
| **2** | `ASSIGNEE_LIVREUR` | Un livreur accepte la course. Le client visualise le profil du livreur et sa progression. | Le livreur passe en statut `OCCUPE` (engagement de sa capacité). |
| **3** | `EN_COURS_RETRAIT_DEPOT` | Le livreur se présente au dépôt partenaire de la zone. | Attente de vérification physique au comptoir. |
| **4** | `EN_ROUTE_CLIENT` | **Le Gérant de dépôt valide** la remise de la bouteille pleine au livreur (`1 clic` / scan pass). | `-1 Bouteille Pleine` au dépôt / `+1 Bouteille Pleine` sous responsabilité du livreur. |
| **5** | `ARRIVE_DESTINATION` | Le livreur arrive à l'adresse GPS du client. | Début du contrôle qualité/sécurité par le client. |
| **6** | `LIVREE_EN_ATTENTE_RETOUR` | **Le Client contrôle** la bouteille (capsule, joint, odeur) et **scanne le QR Code** du livreur. Paiement effectué. | Preuve de livraison horodatée ; `+1 Bouteille Vide` chez le livreur (si échange) ; encaissement enregistré. |
| **7** | `CLOTUREE_RECONCILIEE` | Le livreur ramène la bouteille vide au dépôt. **Le Gérant confirme la réception du vide et l'encaissement** (si cash). | `+1 Bouteille Vide` au dépôt ; caisse soldée ; le livreur redevient `LIBRE`. |

---

## 4. Règles Métier & Mécanismes Clés

### 4.1 Algorithme d'Attribution & "Livreur Recommandé"
Lorsqu'un client finalise une livraison, il peut noter le livreur (1 à 5 étoiles) et activer l'option **"Recommander ce livreur"** (ajout en favori pour cette adresse).
1. Lors d'une nouvelle commande du client, le système vérifie en priorité l'état du **Livreur Recommandé** rattaché à l'adresse.
2. **S'il est `LIBRE` et actif dans la zone :** il reçoit une notification prioritaire exclusive pendant **30 à 45 secondes**.
3. **S'il est `OCCUPE`, `HORS_LIGNE` ou ne répond pas dans le délai :** le système bascule automatiquement vers le **livreur libre le plus proche** (rayon GPS progressif).

### 4.2 Gestion des Bouteilles & Consignes
* **Échange standard (Recharge) :** Le client remet une bouteille vide de **même marque et même format** (`6 kg`, `12,5 kg`, `35 kg`). Aucune consigne n'est facturée.
* **Achat avec Consigne :** Le client n'a pas de bouteille vide. Il paie `Prix Gaz + Montant Consigne`. Le livreur n'a pas de bouteille vide à ramener au dépôt à l'étape 7 (le Gérant valide uniquement la clôture financière).
* **Contrôle qualité au retour :** Le Gérant vérifie que la bouteille vide rapportée correspond bien à la marque et au format commandés avant de clôturer la course.

### 4.3 Flux Financiers & Réconciliation
* **Décomposition du prix client :**
  $$\text{Total Client} = \text{Prix Gaz} + \text{Frais de Livraison} + \text{Consigne (si applicable)}$$
* **Modèle de revenus de la plateforme :**
  * Commission prélevée sur les **frais de livraison** (ex. : `20 % à 30 %` pour la plateforme, `70 % à 80 %` pour le livreur).
  * Évolution V2 : Rétrocommission négociée sur volume avec les dépôts partenaires.
* **Modes de paiement :**
  * **Mobile Money (Orange Money / MTN MoMo) :** Encaissé directement par la plateforme ; reversement automatique du prix du gaz au dépôt partenaire et de la part course au portefeuille du livreur après clôture (`CLOTUREE_RECONCILIEE`).
  * **Espèces (Cash à la livraison) :** Le livreur encaisse le client, reverse le montant du gaz au Gérant de dépôt au retour avec la bouteille vide, et la commission plateforme est déduite de son solde/portefeuille interne.

---

## 5. Spécifications Fonctionnelles par Interface

### 5.1 Application Client (Mobile iOS / Android)
* **Inscription / Connexion :** Par numéro de téléphone (OTP SMS).
* **Commande rapide :**
  * Choix de la marque (TotalEnergies, Tradex, SCTM, Ola, etc.) et du format (`6 kg`, `12,5 kg`, `35 kg`).
  * Choix du type : *Échange (j'ai une bouteille vide)* ou *Avec Consigne (première bouteille)*.
  * Sélection d'adresse : Point GPS sur carte + **repère visuel textuel obligatoire** (*ex. : "Portail noir après la pharmacie"*).
  * Indicateur de disponibilité du *Livreur Favori* (si déjà enregistré).
* **Suivi en temps réel :** Barre de progression claire des statuts + carte GPS dès le statut `EN_ROUTE_CLIENT` + bouton d'appel direct au livreur, le client peut aussi contacter le livreur si celui ci met long
* **Réception & Sécurité :**
  * Checklist avant validation (*Capsule scellée intacte ? Aucune odeur de gaz ?*).
  * **Scanner QR Code** intégré pour valider la réception.
  * Écran post-scan : Notation (1 à 5 étoiles) + bouton **"Recommander ce livreur"**.

### 5.2 Application Livreur (Mobile Android / iOS)
* **Onboarding & KYC :** Upload pièce d'identité (CNI), photo, choix de la zone d'activité, paiement/suivi du **Fonds de Sécurité**.
* **Tableau de bord :**
  * Interrupteur principal : `DISPONIBLE` / `INDISPONIBLE`.
  * Jauge de statut du Fonds de Sécurité et des gains cumulés.
* **Exécution de course :**
  * Alerte sonore de nouvelle course (avec badge *Client Fidèle* si commande issue d'une recommandation).
  * Itinéraire GPS vers le dépôt partenaire, puis vers le client.
  * **Écran QR Code Plein Écran :** Présenté au client pour valider la livraison.
  * Récapitulatif de retour dépôt : rappel de la bouteille vide à restituer et du montant cash à remettre au Gérant.

### 5.3 Interface Gérant de Dépôt (Mobile / Tablette — Ultra-rapide)
Conçue pour ne pas ralentir l'activité quotidienne du commerçant partenaire (**action en 1 à 2 clics maximum**) :
* **Gestion des disponibilités du dépôt :** Activation/désactivation rapide des marques et formats en stock (évite les commandes sur un format en rupture).
* **Onglet "Sorties à valider" (`EN_COURS_RETRAIT_DEPOT`) :**
  * Affiche le nom/photo du livreur et le format de bouteille à remettre.
  * Bouton unique : **`Confirmer remise bouteille pleine`** $\rightarrow$ bascule la commande en `EN_ROUTE_CLIENT`.
* **Onglet "Retours & Encaissements" (`LIVREE_EN_ATTENTE_RETOUR`) :**
  * Affiche la bouteille vide attendue et le montant cash à encaisser (si paiement espèces).
  * Validation double : `[x] Bouteille vide reçue` + `[x] Cash encaissé` $\rightarrow$ bascule en `CLOTUREE_RECONCILIEE` et libère le livreur.
* **Historique journalier :** Total des bouteilles vendues via la plateforme et total encaissé sur la journée.

---

## 6. Contrôles Anti-Fraude & Règles Techniques

| Risque identifié | Verrou technique & opérationnel |
| :--- | :--- |
| **Vol ou fuite avec une bouteille** | Blocage de la prise de commande si le Fonds de Sécurité ne couvre pas la valeur marchande ; indemnisation du dépôt via la caution. |
| **Fausse validation de livraison** | Passage à `LIVREE_EN_ATTENTE_RETOUR` impossible sans scan du QR Code dynamique du livreur depuis l'application du client (avec vérification de proximité GPS). |
| **Non-restitution de bouteille vide** | Le livreur reste verrouillé en statut `OCCUPE` tant que le Gérant n'a pas validé le retour physique au dépôt. |
| **Sortie non autorisée au dépôt** | Aucune course ne démarre vers le client sans l'action explicite du Gérant dans son interface. |
| **Rétention d'espèces par le livreur** | Réconciliation obligatoire auprès du Gérant à chaque retour de course ; blocage automatique du compte livreur en cas d'écart signalé. |

---

## 7. Architecture de Données Simplifiée (Modèle Entités)

* **`Zones` :** `id`, `nom`, `polygone_gps`, `tarif_livraison_base`, `commission_plateforme_pct`, `actif`
* **`Depots` :** `id`, `zone_id`, `nom_commercial`, `gps_lat`, `gps_lng`, `gerant_user_id`, `catalogue_disponible_json`
* **`Livreurs` :** `user_id`, `zone_id`, `statut_disponibilite` (`LIBRE`, `OCCUPE`, `HORS_LIGNE`), `montant_caution_bloquee`, `statut_kyc`, `note_moyenne`, `nb_recommandations`
* **`Commandes` :** `id`, `client_id`, `depot_id`, `livreur_id`, `marque`, `format_kg`, `type_operation` (`ECHANGE`, `CONSIGNE`), `statut` (7 états), `prix_gaz`, `frais_livraison`, `montant_consigne`, `mode_paiement`, `qr_token_unique`, `gps_client`, `repere_visuel`, `horodatages_etats_json`
* **`Favoris_Livreurs` :** `id`, `client_id`, `adresse_id`, `livreur_id`, `actif`, `date_recommandation`
* **`Transactions_Caisse` :** `id`, `commande_id`, `type_flux` (`ENCAISSEMENT_CLIENT`, `REVERSEMENT_DEPOT`, `COMMISSION_PLATEFORME`, `GAIN_LIVREUR`), `montant_fcfa`, `statut_reconciliation`

---

## 8. Plan de Déploiement (MVP Pilote)

1. **Étape 1 — Zone Pilote Unique :** Sélectionner 1 quartier dense, signer 1 à 2 dépôts partenaires bien approvisionnés et recruter 5 à 8 livreurs indépendants avec caution validée.
2. **Étape 2 — Lancement & Acquisition Locale :** Communication terrain ciblée autour des points de passage du quartier (flyers avec QR code de téléchargement, partenariats commerces locaux).
3. **Étape 3 — Suivi des KPIs Clés :**
   * Temps moyen d'acceptation par un livreur (`< 2 min`).
   * Délai total commande $\rightarrow$ livraison (`< 35 min`).
   * Taux de réachat client et taux d'utilisation du *Livreur Recommandé*.
   * Taux de réconciliation sans écart en fin de journée (`100 %` visé).