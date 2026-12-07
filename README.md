# GazExpress

Livraison de bouteilles de gaz à domicile au Cameroun : clients, dépôts partenaires et livreurs indépendants.

## État d'avancement

| Brique | État |
| --- | --- |
| Packages partagés (types, validation, règles métier, journal, thème) | ✅ En place, testés |
| App client (`apps/mobile-client`) | ✅ Tous les écrans, **données fictives** |
| App partenaire, livreur + gérant (`apps/mobile-partenaire`) | 🚧 Squelette, écrans à venir |
| API (`apps/api-backend`) | 🚧 Schéma Drizzle et premiers modules, à brancher sur les apps |
| Back-office (`apps/web-admin`) | 🚧 Squelette |

## Contenu du monorepo

| Dossier | Rôle | Techno |
| --- | --- | --- |
| `apps/mobile-client` | App Client | Expo SDK 58, Expo Router, TanStack Query, Zustand |
| `apps/mobile-partenaire` | App Livreur (téléphone) et Gérant (tablette) | Expo SDK 58, Expo Router |
| `apps/web-admin` | Back-office | React 19 + Vite 8 |
| `apps/api-backend` | API, temps réel, tâches | NestJS 12, Drizzle, PostgreSQL + PostGIS |
| `packages/shared-types` | Statuts (12), rôles, opérateurs, types communs | TypeScript |
| `packages/validation` | Schémas Zod (téléphone +237, repère, commande, retrait) | Zod 4 |
| `packages/business-rules` | Table des transitions, plafond de caution, frais, délais | TypeScript + tests |
| `packages/ledger` | Journal comptable en partie double | TypeScript + tests |
| `packages/design-tokens` | Thème « Braise » (couleurs, rayons, polices) | TypeScript |
| `docs/` | PRD, architecture v1.1, machine à états, diagramme de classes | Markdown + Mermaid |

## Prérequis

- Node.js 22 ou plus
- pnpm 10 (`corepack enable` puis `corepack prepare pnpm@10.28.0 --activate`)
- Expo Go sur un téléphone (même Wi-Fi que le PC), ou un émulateur Android, ou simplement un navigateur
- Docker Desktop, **uniquement pour l'API** (PostgreSQL + PostGIS + Redis en local)
- Environ 3 Go d'espace disque libre pour les dépendances

## Démarrage rapide : l'app client

L'app client fonctionne seule, sans API ni base de données.

```bash
pnpm install
pnpm build                                      # compile les packages partagés (à refaire s'ils changent)
pnpm --filter @gazexpress/mobile-client dev
```

Puis, dans le terminal Expo :

- **Android** : scanner le QR code avec Expo Go ;
- **iPhone** : scanner le QR code avec l'appareil photo ;
- **Navigateur** : appuyer sur `w`.

**Connexion de démonstration** : n'importe quel numéro camerounais (ex. `690 12 34 12`), code SMS **`123456`**.

Une fois la commande passée, son statut avance tout seul toutes les 6 secondes (recherche d'un livreur → assignée → récupérée → en route → arrivé), ce qui permet de tester le suivi, le contrôle de la bouteille, le scan (simulé) et la notation.

### Dépannage

- Le téléphone ne trouve pas le PC : `pnpm --filter @gazexpress/mobile-client dev -- --tunnel`.
- Expo Go signale un SDK incompatible : utiliser le navigateur (`w`) ou un émulateur Android Studio.
- Après une mise à jour du SDK : `npx expo install --check` dans l'app mobile concernée.

## App client : organisation

```
apps/mobile-client/src
├── app/                      Écrans (Expo Router, une route = un fichier)
│   ├── index.tsx             Redirige vers /connexion ou /accueil
│   ├── connexion.tsx         Numéro + code SMS
│   ├── (onglets)/            Accueil · Commandes · Compte
│   ├── marque/[id].tsx       Format (6 / 12,5 / 35 kg) et échange ou consigne
│   ├── autres-marques.tsx
│   ├── recap.tsx             Récapitulatif, livreur prioritaire, paiement (OM, MTN, espèces)
│   └── commande/[id]/        suivi · reception (contrôle 4 points + QR) · merci (notation)
├── components/               ui.tsx (boutons, cartes, cases…), CarteMarque, CarteSuivi, LogoPaiement
├── data/
│   ├── api.ts                Contrat GazExpressApi : la seule porte d'accès aux données
│   ├── index.ts              Choix de l'implémentation (aujourd'hui : mockApi)
│   ├── hooks.ts              Hooks TanStack Query utilisés par les écrans
│   └── mock/                 Données fictives et API simulée en mémoire
├── store/session.ts          Session et panier (Zustand)
├── lib/format.ts             FCFA, téléphones, libellés de statut, dates
└── theme.ts                  Typographie et ombres à partir de @gazexpress/design-tokens
```

### Passer des données fictives à la vraie API

Les écrans n'appellent jamais l'API directement : ils passent par les hooks de `data/hooks.ts`, qui utilisent l'objet `api`. Pour brancher le backend :

1. écrire `data/http/httpApi.ts` qui implémente `GazExpressApi` avec des appels HTTP ;
2. remplacer, dans `data/index.ts`, `export const api = mockApi` par `export const api = httpApi`.

Aucun écran n'a besoin d'être modifié. L'API simulée applique déjà la table des transitions de `@gazexpress/business-rules` : les mêmes règles valent côté serveur.

### Styles

Les écrans utilisent `StyleSheet` de React Native avec les tokens du thème « Braise » (`@gazexpress/design-tokens`). Ne pas coder de couleur, de rayon ou de police en dur : passer par `theme.ts`.

## API et base de données

```bash
copy .env.example .env    # Windows (cp sur macOS/Linux)
pnpm db:up                # lance PostgreSQL/PostGIS et Redis

# activer PostGIS (une fois)
docker exec -i gazexpress-postgres psql -U gazexpress -d gazexpress < apps/api-backend/drizzle/0000_postgis.sql
# générer puis appliquer les migrations depuis le schéma Drizzle
pnpm --filter @gazexpress/api-backend db:generate
pnpm --filter @gazexpress/api-backend db:migrate

pnpm --filter @gazexpress/api-backend dev       # API sur http://localhost:3000/sante
pnpm --filter @gazexpress/web-admin dev         # admin sur http://localhost:5173
pnpm --filter @gazexpress/mobile-partenaire dev # app partenaire
```

## Commandes utiles

| Commande | Effet |
| --- | --- |
| `pnpm build` | Compile tous les packages et apps |
| `pnpm typecheck` | Vérifie les types partout |
| `pnpm test` | Tests des règles métier, du journal et de l'API |
| `pnpm db:up` / `pnpm db:down` | Démarre ou arrête PostgreSQL et Redis |

## Règles de travail

- Les montants sont des **entiers en FCFA**, partout.
- Toute logique métier partagée va dans `packages/` et y est testée avant d'être utilisée par une app.
- Un changement de statut de commande passe **toujours** par `verifierTransition` (`@gazexpress/business-rules`).
- Côté apps, l'accès aux données passe **toujours** par `data/` (jamais d'appel réseau dans un écran).
- Le design (maquettes, thème) se décide dans la session de design ; ce dépôt l'implémente.

## Documents

- [PRD v1.0](docs/prd-v1.0.md)
- [Architecture technique v1.1](docs/architecture-technique-v1.1.md)
- [Machine à états](docs/machine-a-etats.md)
- [Diagramme de classes](docs/diagramme-classes.md)
