# Africa Space

**La première plateforme numérique mondiale du secteur spatial, née d'Afrique.**
`africaspace.africa`

Africa Space rend l'écosystème spatial africain et mondial **visible, connecté et accessible** : un annuaire mondial des acteurs, une carte interactive, une page vitrine de l'Agence Spatiale Africaine (AfSA), un calendrier d'événements, des notifications et une API publique. Emphase africaine, multilingue.

Projet **OCTAL 360**, sous patronage envisagé de l'**Africa Space Expo (ASPEX)** et de l'**Agence Spatiale Africaine (AfSA)**. Cible : présentation institutionnelle du **18 septembre 2026**.

---

## Sommaire

- [Fonctionnalités (V1)](#fonctionnalités-v1)
- [Architecture & stack](#architecture--stack)
- [Structure du dépôt](#structure-du-dépôt)
- [Modèle de rôles](#modèle-de-rôles)
- [Démarrer en local](#démarrer-en-local)
- [Variables d'environnement](#variables-denvironnement)
- [Surface de l'API](#surface-de-lapi)
- [Modèle de données](#modèle-de-données)
- [Décisions techniques](#décisions-techniques)
- [Déploiement](#déploiement)
- [Reste à faire](#reste-à-faire)

---

## Fonctionnalités (V1)

Les 7 piliers fonctionnels, tous implémentés et vérifiés de bout en bout :

| Domaine | Fonctions | Détails |
|---|---|---|
| **Annuaire** | F-ANN-01/02/03/04/05/06 | Recherche plein-texte (tsvector + préfixe), filtres multicritères avec facettes, fiche entité SEO (Open Graph + Schema.org), workflow de revendication (Claim), niche auto-administrée (édition + versionnage + upload logo), seed d'entités africaines. |
| **Carte** | F-CARTE-01/02/03 | MapLibre GL, style « cosmique » sombre, marqueurs colorés par type, clustering, popup → fiche, filtres synchronisés à l'URL. |
| **Page AfSA** | F-ASA-01/03 | Page de prestige (mandat, 55 nations, programmes, partenariat) + baromètre spatial avec compteurs live et animation. |
| **Authentification** | F-AUTH-01/02/03 | Magic Link + Google OAuth + email/mot de passe, 6 rôles RBAC, MFA TOTP, onboarding. |
| **Événements** | F-EVT-01/02/03 | Calendrier, phase (avant/pendant/après) calculée à la lecture, publication par les entités, modération. |
| **Notifications** | F-NOTIF-01 | Centre de notifications in-app (cloche + compteur non-lus), déclenchement push OneSignal câblé. |
| **API publique** | F-API-01/02 | REST versionnée `/api/v1`, tokens Bearer hachés SHA-256, rate limiting par plan (en-têtes `X-RateLimit-*`). |
|| **Hero animé** | F-HERO-01 | Scènes vidéo spatiales en boucle sur la landing page, hébergées dans `web/public/`. |

Multilingue **FR / EN** (architecture i18n prête ; langues africaines prévues en V2).

---

## Architecture & stack

Monorepo à deux modules déployables, sans outil de workspace (chacun autonome).

### `api/` — Backend
- **Runtime** Bun · **framework** [Hono](https://hono.dev) 4
- **ORM** [Drizzle](https://orm.drizzle.team) · **base** PostgreSQL 16 + **PostGIS** (carte) + **pgvector** (recherche sémantique future) + **pg_trgm** (suggestions) + **unaccent**
- **Auth** [Better-Auth](https://better-auth.com) (plugins `organization`, `magicLink`, `admin`, `twoFactor`, `i18n`)
- **Jobs** pg-boss + pattern outbox transactionnel (prêt) · **email** Resend · **stockage** S3-compatible (R2 en prod, MinIO en dev)
- Client RPC **type-safe** : `AppType` exporté et consommé côté web via `hc<AppType>`.

### `web/` — Front
- **Vite** + **React 19** + **TanStack Router** (file-based) + **TanStack Query**
- **Tailwind CSS v4** (thème cosmique) · **MapLibre GL** + react-map-gl · **Zustand** · **react-i18next**
- Lint/format **Biome**.

---

## Structure du dépôt

```
africaspace/
├── api/                      # Backend Bun/Hono/Drizzle
│   ├── src/
│   │   ├── auth/             # config Better-Auth, rôles, permissions
│   │   ├── db/               # schéma Drizzle (auth généré + business), migrations
│   │   ├── lib/              # ids, geojson, slug, search, mailer, notify, token, errors
│   │   ├── middleware/       # session, require-auth/org/permission/platform, error
│   │   ├── routes/           # entities, claims, events, barometre, niche, notifications,
│   │   │                     #   api-tokens, public-v1, me
│   │   ├── storage/          # client S3/R2
│   │   ├── app.ts            # assemblage Hono → AppType
│   │   └── index.ts          # entrée serveur
│   ├── drizzle/              # migrations SQL (+ prelude/postlude)
│   ├── scripts/              # seed, wait-for-db, fix-custom-types
│   ├── packages/api-types/   # types partagés avec le web (AppType, Session)
│   └── docker-compose.yml    # Postgres (PostGIS+pgvector) + MinIO (dev)
└── web/                      # Front Vite/React
    ├── public/
    │   ├── video_scenes_pour_le_hero_homme/   # vidéos du hero (scènes spatiales)
    │   └── …
    └── src/
        ├── routes/           # pages (annuaire, carte, événements, AfSA, auth, dashboard…)
        ├── components/       # entity-card, count-up, notification-bell, ui…
        └── lib/              # api (RPC), auth, entities, events, barometre, niche, seo
```

---

## Modèle de rôles

Six rôles, répartis en deux niveaux :

- **Rôles plateforme** (globaux, via le plugin `admin`, portés par `user.role`) :
  `member` → `moderator` → `admin` → `asa` (AfSA : admin + prérogatives exclusives).
- **Rôle par entité** (via le plugin `organization`) : `entity_manager`, owner de l'organisation liée à une entité après approbation d'une revendication.

Le multi-tenant repose sur `requireOrg` + filtrage systématique par `organizationId` dans chaque handler (defense-in-depth). MFA TOTP requis pour les rôles privilégiés.

---

## Démarrer en local

Prérequis : **Bun**, **Docker**.

```bash
# 1. API
cd api
cp .env.example .env               # ajuster si besoin (voir ci-dessous)
docker compose up -d               # Postgres (PostGIS+pgvector) + MinIO
bun install --ignore-scripts       # --ignore-scripts : évite le build natif de better-sqlite3
bun run db:sync                    # génère le schéma auth + applique les migrations
bun run seed                       # 18 entités africaines réelles + baromètre + événements
bun run dev                        # API sur http://localhost:3000

# 2. Web (autre terminal)
cd web
cp .env.example .env
bun install --ignore-scripts
bun run dev                        # SPA sur http://localhost:5173
```

Ports dev : API `3000`, web `5173`, Postgres `5443`, MinIO `9010`/`9011` (console).

Commandes utiles (API) : `bun run db:studio` (Drizzle Studio), `bun run reset` (recrée la base), `bun run typecheck`, `bun run test`.

---

## Variables d'environnement

Chaque module a son **`.env.example`** documenté — copier en `.env`. Les secrets réels ne sont **jamais** committés.

**`api/.env`** (principales) :

| Variable | Rôle |
|---|---|
| `DATABASE_URL` | connexion Postgres |
| `BETTER_AUTH_URL` / `BETTER_AUTH_SECRET` | auth (secret ≥ 32 car., `openssl rand -base64 48`) |
| `COOKIE_DOMAIN` | cookies cross-sous-domaines en prod (ex. `.africaspace.africa`) |
| `ALLOWED_ORIGINS` | origines CORS autorisées |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | OAuth Google (optionnel) |
| `S3_*` | stockage objet (R2 prod / MinIO dev) |
| `RESEND_API_KEY` / `MAIL_FROM` | emails transactionnels (sans clé → log console en dev) |
| `ONESIGNAL_APP_ID` / `ONESIGNAL_API_KEY` | push web (optionnel) |

**`web/.env`** : `VITE_API_URL`, `VITE_APP_URL` (inlinées au build).

---

## Surface de l'API

Groupes de routes montés dans `api/src/app.ts` :

| Préfixe | Rôle |
|---|---|
| `/api/auth/*` | Better-Auth (signin, signup, magic link, OAuth, MFA, organizations) |
| `/entities` | annuaire (liste + facettes), `/geojson` (carte), `/:slug` (fiche) |
| `/claims` | revendications (soumission, mine, pending, approve/reject) |
| `/events` | calendrier (liste, détail, création, modération) |
| `/barometre` | métriques du baromètre (GET public, PUT admin) |
| `/niche` | édition de la niche gérée (GET, PATCH, upload logo) |
| `/notifications` | notifications in-app |
| `/api-tokens` | gestion des tokens d'API publique |
| `/api/v1/*` | **API publique** (Bearer + rate limiting) : entities, events |
| `/me`, `/health` | profil courant, santé |

---

## Modèle de données

Tables métier (`api/src/db/schema/business.ts`) : `entity` (PostGIS + tsvector généré + certif ASA), `entity_claim`, `niche_version`, `mission`, `event`, `barometre_metric`, `api_token`, `api_usage_counter`, `notification`, `outbox`. Tables d'auth générées par Better-Auth (`auth.ts`).

Pipeline de migration en trois temps : `prelude.sql` (extensions) → migrations Drizzle → `postlude.sql` (colonne `search_vector` générée, index GIN/GIST/trigram).

---

## Décisions techniques

Le SFD prescrivait Next.js + Supabase + Vercel ; le projet réutilise la **stack maison** (Bun/Hono/Drizzle + VPS/Traefik). Adaptations assumées :

- **Phase des événements** calculée à la lecture (expression SQL) plutôt qu'en colonne générée `now()` — impossible en Postgres — et sans cron. Plus simple et toujours fraîche.
- **Carte** en MapLibre + tuiles sombres CARTO (gratuit, sans token) au lieu de Mapbox premium.
- **Baromètre** en polling léger plutôt qu'un canal temps réel externe.
- **Rate limiting** via compteur Postgres (fenêtre horaire) plutôt que Redis.
- **SEO** : rendu client + Open Graph/Schema.org ; le prérendu/SSG des pages publiques reste un chantier (voir ci-dessous).

---

## Déploiement

Cible : **Docker Compose derrière le Traefik existant** du VPS OCTAL 360, sur `africaspace.africa` (web) + `api.africaspace.africa` (API), cookies `.africaspace.africa`. La configuration de prod (`docker-compose.prod.yml`, Dockerfiles, runbook) est transposable depuis le projet GeoWatch et reste à finaliser.

---

## Reste à faire

- Configuration de déploiement prod (compose + Traefik + DNS + certs) et clés (Resend, Google, OneSignal).
- Collecte/vérification des ~200 entités africaines finales (chantier éditorial).
- Prérendu SSG des pages publiques pour le SEO des crawlers statiques.
- Vue calendrier mensuelle des événements ; upload du justificatif de revendication vers R2 ; tests E2E Playwright.
- Traduction EN complète ; validation de la page AfSA par l'ASPEX.
