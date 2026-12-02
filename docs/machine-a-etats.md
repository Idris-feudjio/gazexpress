# Machine à états d'une commande

**12 statuts** : 7 du parcours nominal + 5 d'exception. Source de vérité dans le code :
`packages/business-rules/src/transitions.ts` (le serveur refuse toute transition absente de la table).

```mermaid
stateDiagram-v2
    direction TB

    [*] --> EN_ATTENTE_ATTRIBUTION : commande validée (paiement Mobile Money réussi, ou espèces)

    EN_ATTENTE_ATTRIBUTION --> ASSIGNEE_LIVREUR : livreur accepte
    ASSIGNEE_LIVREUR --> EN_COURS_RETRAIT_DEPOT : arrivée zone GPS du dépôt
    EN_COURS_RETRAIT_DEPOT --> EN_ROUTE_CLIENT : gérant remet la pleine
    EN_ROUTE_CLIENT --> ARRIVE_DESTINATION : arrivée chez le client
    ARRIVE_DESTINATION --> LIVREE_EN_ATTENTE_RETOUR : QR scanné ou code de secours
    LIVREE_EN_ATTENTE_RETOUR --> CLOTUREE_RECONCILIEE : vide + caisse reçus (ou clôture auto consigne MoMo)

    ASSIGNEE_LIVREUR --> EN_ATTENTE_ATTRIBUTION : désistement / retard
    EN_COURS_RETRAIT_DEPOT --> EN_ATTENTE_ATTRIBUTION : désistement
    EN_COURS_RETRAIT_DEPOT --> ASSIGNEE_LIVREUR : rupture, autre dépôt

    EN_ATTENTE_ATTRIBUTION --> ANNULEE : client / aucun livreur (20 min)
    ASSIGNEE_LIVREUR --> ANNULEE : client (frais de déplacement)
    EN_COURS_RETRAIT_DEPOT --> ANNULEE : client / rupture sans alternative

    EN_ROUTE_CLIENT --> ECHEC_LIVRAISON : incident en route
    ARRIVE_DESTINATION --> ECHEC_LIVRAISON : absent, refus, vide non conforme
    ECHEC_LIVRAISON --> CLOTUREE_SANS_VENTE : gérant récupère la pleine
    ECHEC_LIVRAISON --> LITIGE : pleine non rapportée (3 h)

    LIVREE_EN_ATTENTE_RETOUR --> LITIGE : retard, écart de caisse, vide refusé
    LITIGE --> CLOTUREE_RECONCILIEE : admin, en faveur du livreur
    LITIGE --> CLOTUREE_AVEC_SAISIE : admin, saisie de caution

    CLOTUREE_RECONCILIEE --> [*]
    ANNULEE --> [*]
    CLOTUREE_SANS_VENTE --> [*]
    CLOTUREE_AVEC_SAISIE --> [*]
```

## Qui peut déclencher quoi

| De | Vers | Acteurs | Motif obligatoire |
| --- | --- | --- | --- |
| EN_ATTENTE_ATTRIBUTION | ASSIGNEE_LIVREUR | Livreur | Non |
| EN_ATTENTE_ATTRIBUTION | ANNULEE | Client, Système | Oui |
| ASSIGNEE_LIVREUR | EN_COURS_RETRAIT_DEPOT | Livreur, Système | Non |
| ASSIGNEE_LIVREUR | EN_ATTENTE_ATTRIBUTION | Livreur, Système | Oui |
| ASSIGNEE_LIVREUR | ANNULEE | Client | Oui |
| EN_COURS_RETRAIT_DEPOT | EN_ROUTE_CLIENT | Gérant | Non |
| EN_COURS_RETRAIT_DEPOT | ASSIGNEE_LIVREUR | Système | Oui |
| EN_COURS_RETRAIT_DEPOT | EN_ATTENTE_ATTRIBUTION | Livreur, Système | Oui |
| EN_COURS_RETRAIT_DEPOT | ANNULEE | Client, Gérant | Oui |
| EN_ROUTE_CLIENT | ARRIVE_DESTINATION | Livreur, Système | Non |
| EN_ROUTE_CLIENT | ECHEC_LIVRAISON | Livreur | Oui |
| ARRIVE_DESTINATION | LIVREE_EN_ATTENTE_RETOUR | Client (QR), Livreur (code de secours) | Non |
| ARRIVE_DESTINATION | ECHEC_LIVRAISON | Livreur, Client | Oui |
| LIVREE_EN_ATTENTE_RETOUR | CLOTUREE_RECONCILIEE | Gérant, Système | Non |
| LIVREE_EN_ATTENTE_RETOUR | LITIGE | Gérant, Système | Oui |
| ECHEC_LIVRAISON | CLOTUREE_SANS_VENTE | Gérant | Non |
| ECHEC_LIVRAISON | LITIGE | Système | Oui |
| LITIGE | CLOTUREE_RECONCILIEE | Admin | Oui |
| LITIGE | CLOTUREE_AVEC_SAISIE | Admin | Oui |

Délais et escalades : `packages/business-rules/src/delais.ts`.
