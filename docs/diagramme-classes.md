# Diagramme de classes du domaine

Implémentation : `apps/api-backend/src/db/schema.ts` (tables) et `packages/shared-types` (énumérations).
Tables techniques non représentées : `idempotency_keys`, `audit_log`, sessions, OTP, réconciliations.

```mermaid
classDiagram
direction TB

class User {
  +uuid id
  +string telephone
  +Role role
  +bool actif
}
class Client
class Livreur {
  +StatutLivreur statut
  +StatutKyc statutKyc
  +float noteMoyenne
  +int nbRecommandations
}
class GerantDepot
class Admin
class KycDocument {
  +string type
  +string cleStockage
  +StatutKyc statut
}
class FondsSecurite {
  +int montantRequis
  +int montantVerse
}
class Zone {
  +string nom
  +Polygon polygone
}
class Depot {
  +string nomCommercial
  +Point position
}
class StockDepot {
  +string marque
  +FormatKg format
  +bool disponible
}
class Tarif {
  +string marque
  +FormatKg format
  +int prixGaz
  +int consigne
  +int fraisLivraison
  +int commissionPct
}
class Adresse {
  +string libelle
  +Point position
  +string repereVisuel
}
class FavoriLivreur {
  +bool actif
}
class Commande {
  +string marque
  +FormatKg format
  +TypeOperation typeInitial
  +TypeOperation typeFinal
  +StatutCommande statut
  +int prixGaz
  +int fraisLivraison
  +int montantConsigne
  +ModePaiement modePaiement
}
class CommandeTransition {
  +StatutCommande de
  +StatutCommande vers
  +string acteur
  +Point position
  +string motif
}
class Notation {
  +int note
  +string[] tags
}
class Litige {
  +string motif
  +string decision
  +int montantSaisi
}
class Paiement {
  +Operateur operateur
  +string numero
  +int montant
  +StatutPaiement statut
}
class Retrait {
  +Operateur operateur
  +string numero
  +int montant
  +bool titulaireVerifie
  +StatutRetrait statut
}
class Compte {
  +TypeCompte type
  +uuid proprietaireId
}
class Ecriture {
  +string transactionId
  +int montant
  +string motif
}

User "1" -- "0..1" Client
User "1" -- "0..1" Livreur
User "1" -- "0..1" GerantDepot
User "1" -- "0..1" Admin
Livreur "1" *-- "*" KycDocument
Livreur "1" *-- "1" FondsSecurite
Livreur "*" --> "1" Zone
Zone "1" *-- "*" Depot
Zone "1" -- "*" Tarif
Depot "1" *-- "*" StockDepot
GerantDepot "*" --> "1" Depot
Client "1" *-- "*" Adresse
Adresse "1" -- "0..1" FavoriLivreur
FavoriLivreur "*" --> "1" Livreur
Client "1" --> "*" Commande
Commande "*" --> "1" Adresse
Commande "*" --> "1" Depot
Commande "*" --> "0..1" Livreur
Commande "1" *-- "*" CommandeTransition
Commande "1" -- "0..1" Notation
Commande "1" -- "0..1" Litige
Commande "1" -- "*" Paiement
Livreur "1" --> "*" Retrait
Compte "1" -- "*" Ecriture
Paiement ..> Ecriture
Retrait ..> Ecriture
```
