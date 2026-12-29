# White Shop — E-commerce white-label SaaS

Plateforme e-commerce multi-clients basée sur **Medusa v2** et **Next.js 14**.

---

## Stack

- **Backend** : Medusa v2, PostgreSQL 16, Redis 7
- **Frontend** : Next.js 14 (App Router), Tailwind CSS, next-intl v4
- **DevOps** : Docker, Docker Compose, Traefik (client), GitHub Actions
- **Tests** : Jest (backend), Playwright (E2E)

---

## Démarrage rapide (autre machine)

### Prérequis

- Node.js 20
- npm
- Docker et Docker Compose

### 1. Cloner et installer

```bash
git clone <repo>
cd white_ecom
npm install
```

### 2. Créer les fichiers d’environnement

`docker-compose.yml` attend un `.env` unique à la racine. Copie `.env.example` puis ajuste :

```bash
cp .env.example .env
```

Variables minimales : `DATABASE_URL`, `REDIS_URL`, `JWT_SECRET`, `COOKIE_SECRET`, `STORE_CORS`, `ADMIN_CORS`, `AUTH_CORS`, `CLIENT_NAME`, `SITE_URL`, `MEDUSA_BACKEND_URL`, `NEXT_PUBLIC_MEDUSA_BACKEND_URL`, `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SITE_URL`.

La clé `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` est générée une fois le backend démarré (voir étape 4).

### 3. Build et lancer Docker

```bash
docker compose up -d --build
```

- Storefront : `http://localhost:3000`
- API Medusa : `http://localhost:9000`

### 4. Créer un admin + une clé publishable

```bash
# Admin user
docker compose exec backend npx medusa user -e admin@example.com -p password

# Login et récupération du token
TOKEN=$(curl -s -X POST http://localhost:9000/auth/user/emailpass \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@example.com","password":"password"}' | jq -r '.token')

# Créer la clé publishable
curl -s -X POST http://localhost:9000/admin/api-keys \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"title":"Storefront Key","type":"publishable"}'
```

Copie la valeur `token` (`pk_...`) dans `.env` (`NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY`), puis redémarre le storefront :

```bash
docker compose up -d storefront
```

---

## Lancer en développement (hors Docker)

```bash
# Terminal 1
npm run backend:dev

# Terminal 2
npm run storefront:dev
```

---

## Scripts de déploiement client

Provision complet en une commande (scaffold + stack + seed + clé publishable) :

```bash
./scripts/provision-client.sh boutique-jean boutique-jean.com \
  --admin-email jean@boutique-jean.com
```

Ou manuellement, étape par étape :

```bash
./scripts/new-client.sh boutique-jean boutique-jean.com
./scripts/deploy-client.sh boutique-jean
./scripts/backup-client.sh boutique-jean
```

Options utiles : `BACKUP_S3_BUCKET` (upload offsite), `BACKUP_RETENTION_DAYS`,
`BACKUP_DRY_RUN=1`, `MEDUSA_FF_TRANSLATION=true` (traductions catalogue).

---

## Déploiement principal (production)

1. Générer les images :

```bash
# Local
npm run build
npm run test
docker compose build

# Ou via CI/CD : push sur dev ou tag v*. Les images backend/storefront sont
# publiées sur GHCR ; le backend est aussi publié sous l'ancien nom
# ghcr.io/<owner>/white_ecom-api utilisé par le cron du VPS de production.
# Pour déclencher automatiquement le déploiement Vercel du storefront,
# ajouter le secret GitHub VERCEL_DEPLOY_HOOK.
```

2. Créer `.env.production` à partir du template :

```bash
cp .env.production.template .env.production
# Éditer DOMAIN, ACME_EMAIL, secrets, clés Stripe/PK, etc.
```

3. Lancer le stack principal :

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml up -d
```

4. Activer la mise à jour automatique du backend sur le VPS :

```bash
cp scripts/deploy-vps.sh /root/apps/white-ecom/deploy-vps.sh
chmod +x /root/apps/white-ecom/deploy-vps.sh
# Cron à ajouter sur le VPS :
# */5 * * * * /root/apps/white-ecom/deploy-vps.sh >> /var/log/white-ecom-deploy.log 2>&1
```

Le script tire l’image GHCR, recrée seulement ce qui a changé, puis supprime les
anciennes images backend du projet sans utiliser de prune global (dangereux sur le
VPS partagé). Il utilise `docker-compose.prod.yml` et `.env.production` par défaut.
Variables d’adaptation possibles : `APP_DIR`, `COMPOSE_FILE`, `ENV_FILE`,
`BACKEND_IMAGE`, `LOCAL_BACKEND_IMAGE` (`ENV_FILE=` désactive `--env-file`).

5. Vérifier :

```bash
./scripts/verify.sh
```

> Nécessite les ports 80 et 443 libres et un nom de domaine pointant vers le serveur.

---

## Architecture

- Mono-repo `npm` workspaces avec `turbo`
- `apps/backend` : API commerce Medusa
- `apps/storefront` : boutique Next.js avec i18n `[locale]`
- `clients/` : configurations et backups par client
- `docker-compose.client.yml.template` : template de déploiement client avec Traefik

---

## Fonctionnalités récentes

### Système de design blanc-étiquette

- Presets design (`modern`, `corporate`, `minimalist`, `luxury`, `playful`)
- Variables CSS injectées automatiquement par client
- Contenu `content.json` par client avec fallback par défaut (fr/en)

### SEO & découverte

- `robots.txt`, `sitemap.xml`, JSON-LD `Product`, `BreadcrumbList`
- Hreflang + canonical par page
- `public/llms.txt` pour les crawlers LLM

### Pages storefront

- `/[locale]/` (home), `/[locale]/products`, `/[locale]/products/[handle]`, `/[locale]/cart`, `/[locale]/checkout`
- Politiques : `/[locale]/shipping`, `/[locale]/returns`, `/[locale]/privacy`, `/[locale]/legal`, `/[locale]/terms`
- Contact : `/[locale]/contact` avec email, téléphone, adresse, horaires, réseaux sociaux depuis `content.json`

### Google Merchant

- `GET /store/feed/{google,facebook,pinterest,tiktok}` : CSVs adaptés à chaque plateforme
- Gestion des attributs : `condition`, `color`, `size`, `age_group`, `gender`, `gtin`, `mpn`, `google_product_category`
- Disponibilité calculée depuis l’inventaire Medusa

### Google Ads

- Injection dynamique du tag (`gtagId`)
- Events : `view_item_list`, `view_item`, `add_to_cart`, `begin_checkout`, `purchase`

### Admin

- `/app/content` — éditeur visuel de `content.json` (formulaire + aperçu live)
- `/app/onboarding` — onboarding boutique (nom, design, modèle économique, devises, pays)
- `/app/dashboard` — métriques (produits, clients, commandes, revenus)
- `/app/quick-product` — ajout / édition rapide de produit (une page)
- `/app/csv` — import / export CSV des produits
- `/app/clients` — liste et création des boutiques white-label
- `/admin/content` / `/admin/config` — API de lecture/écriture `content.json` et `config.json`
- `/admin/clients` — API de gestion des clients

---

## Notes

- `getStoreConfig` appelle `/store/store-config` (custom route) et fallback sur les valeurs par défaut en cas d’erreur.
- L’admin UI est désactivé en mode `medusa start` ; exécute `npx medusa develop` pour l’activer.
- Les fichiers `.env.*` ne sont jamais commités.
