# GazExpress

Livraison de bouteilles de gaz à domicile au Cameroun : clients, dépôts partenaires et livreurs indépendants.

## Contenu du monorepo

| Dossier | Rôle | Techno |
| --- | --- | --- |
| `apps/mobile-client` | App Client | Expo SDK 58, Expo Router |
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
- Docker Desktop (PostgreSQL + PostGIS + Redis en local)
- Expo Go sur un téléphone, ou un émulateur Android

## Démarrage

```bash
pnpm install          # installe tout le monorepo
pnpm build            # compile les packages partagés
pnpm test             # tests des règles métier, du journal et de l'API

copy .env.example .env    # Windows (cp sur macOS/Linux)
pnpm db:up            # lance PostgreSQL/PostGIS et Redis

pnpm --filter @gazexpress/api-backend dev       # API sur http://localhost:3000/sante
pnpm --filter @gazexpress/web-admin dev         # admin sur http://localhost:5173
pnpm --filter @gazexpress/mobile-client dev     # app client (QR code pour Expo Go)
pnpm --filter @gazexpress/mobile-partenaire dev # app partenaire
```

Après la première installation, lancez `npx expo install --check` dans chaque app mobile pour aligner les versions natives sur le SDK.

### Base de données

```bash
# 1. activer PostGIS (une fois)
docker exec -i gazexpress-postgres psql -U gazexpress -d gazexpress < apps/api-backend/drizzle/0000_postgis.sql
# 2. générer puis appliquer les migrations depuis le schéma Drizzle
pnpm --filter @gazexpress/api-backend db:generate
pnpm --filter @gazexpress/api-backend db:migrate
```

## Règles de travail

- Les montants sont des **entiers en FCFA**, partout.
- Toute logique métier partagée va dans `packages/` et y est testée avant d'être utilisée par une app.
- Un changement de statut de commande passe **toujours** par `verifierTransition` (`@gazexpress/business-rules`).
- Le design (maquettes, thème) se décide dans la session de design ; ce dépôt l'implémente.

## Documents

- [PRD v1.0](docs/prd-v1.0.md)
- [Architecture technique v1.1](docs/architecture-technique-v1.1.md)
- [Machine à états](docs/machine-a-etats.md)
- [Diagramme de classes](docs/diagramme-classes.md)
