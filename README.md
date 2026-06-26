# RiftArena

![CI](https://github.com/le-plat-jonathan/RiftArena/actions/workflows/ci.yml/badge.svg)

Plateforme web de gestion de tournois League of Legends en élimination directe (BO3) avec simulation de draft via l'API Riot Games, système d'elo, paiement Stripe et espace de découverte de joueurs pour recruteurs.

---

## Stack technique

| Couche | Technologie |
|--------|-------------|
| Frontend | React (Vite) |
| Backend | Node.js + Fastify |
| BDD relationnelle | PostgreSQL |
| BDD NoSQL | Redis (cache API Riot + sessions) |
| Paiement | Stripe |
| API externe | Riot Games API + Data Dragon CDN |
| Conteneurs | Docker + docker-compose |
| CI/CD | GitHub Actions |
| Auth | JWT (access token + refresh token) |
| Hash | bcrypt |

---

## Lancer le projet

```bash
# Cloner le dépôt
git clone https://github.com/prenom-nom/fil-rouge-b3
cd fil-rouge-b3

# Copier les variables d'environnement
cp .env.example .env
# Remplir les valeurs dans .env (voir section Variables d'environnement)

# Lancer tous les services
docker-compose up --build
```

| Service | URL |
|---------|-----|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:3000 |
| PostgreSQL | localhost:5432 |
| Redis | localhost:6379 |

---

## Structure du dépôt

```
fil-rouge-b3/
├── frontend/               # App React (Vite)
│   ├── src/
│   │   ├── components/     # Composants réutilisables
│   │   ├── pages/          # Pages de l'application
│   │   ├── hooks/          # Custom hooks
│   │   ├── services/       # Appels API
│   │   └── store/          # State global
│   ├── Dockerfile
│   └── vite.config.js
├── backend/                # API Fastify
│   ├── src/
│   │   ├── routes/         # Définition des routes
│   │   ├── controllers/    # Logique des endpoints
│   │   ├── services/       # Logique métier
│   │   ├── models/         # Modèles / requêtes SQL
│   │   ├── middlewares/    # Auth JWT, validation, erreurs
│   │   ├── plugins/        # Plugins Fastify (db, redis, stripe)
│   │   └── utils/          # Helpers, constantes
│   ├── Dockerfile
│   └── package.json
├── tests/                  # Tests E2E et d'intégration
├── docs/                   # Documentation technique
│   ├── cahier-des-charges.pdf
│   ├── maquettes/
│   ├── architecture.png
│   ├── mcd.png
│   ├── mld.png
│   ├── plan-de-tests.md
│   └── bilan.md
├── .github/
│   └── workflows/          # Pipelines CI/CD
├── docker-compose.yml
├── docker-compose.dev.yml
└── .env.example
```

---

## Variables d'environnement

Copier `.env.example` en `.env` et remplir toutes les valeurs.

```env
# Base de données PostgreSQL
POSTGRES_USER=riftarena
POSTGRES_PASSWORD=changeme
POSTGRES_DB=riftarena_db
DATABASE_URL=postgresql://riftarena:changeme@postgres:5432/riftarena_db

# Redis
REDIS_URL=redis://redis:6379

# JWT
JWT_SECRET=your_jwt_secret_here
JWT_REFRESH_SECRET=your_refresh_secret_here
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Stripe
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_TOURNAMENT_PRICE=499  # Prix création tournoi en centimes

# Riot Games API
RIOT_API_KEY=RGAPI-...
RIOT_API_BASE_URL=https://euw1.api.riotgames.com
DATA_DRAGON_VERSION=14.8.1  # Version du patch courant

# App
PORT=3000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173

# Redis cache TTL (en secondes)
RIOT_CACHE_TTL=21600  # 6 heures
```

> La clé API Riot (développement) est renouvelable toutes les 24h sur https://developer.riotgames.com

---

## Architecture

```
┌─────────────────┐         ┌──────────────────────┐
│   React (Vite)  │────────▶│   Fastify API         │
│   :5173         │  HTTP   │   :3000               │
└─────────────────┘         └──────┬───────┬────────┘
                                   │       │
                          ┌────────┘       └────────┐
                          ▼                         ▼
                  ┌──────────────┐       ┌──────────────┐
                  │  PostgreSQL  │       │    Redis      │
                  │  :5432       │       │    :6379      │
                  └──────────────┘       └──────────────┘
                                                │
                                    ┌───────────┘
                                    ▼
                          ┌──────────────────┐
                          │  API Riot Games  │
                          │  + Data Dragon   │
                          └──────────────────┘
```

---

## Domaines métier et règles importantes

Claude Code doit connaître ces règles avant de modifier la logique métier :

**Équipes**
- Un joueur ne peut appartenir qu'à une seule équipe à la fois (RG-05)
- Chaque rôle top/jungle/mid/bot/support ne peut être occupé qu'une fois par équipe (RG-06)
- Une équipe doit avoir exactement 5 joueurs avec 5 rôles distincts pour s'inscrire à un tournoi (RG-07)
- Seul le capitaine peut modifier le roster (RG-08)
- Expulsion impossible si l'équipe est dans un tournoi en cours (RG-10)
- Le tag d'équipe est unique, 2-5 caractères alphanumériques (RG-11)

**Tournois**
- Le nombre max d'équipes doit être une puissance de 2 : 4, 8, 16 ou 32 (RG-12)
- Minimum 4 équipes inscrites pour lancer le tournoi (RG-13)
- Le bracket est généré aléatoirement au lancement et est immuable (RG-18)
- Les inscriptions sont clôturées dès le lancement (RG-15)

**Simulation de draft**
- Données champions et winrates cachées dans Redis (TTL 6h) (RG-25)
- 5 bans par équipe (ciblant les champions au winrate le plus élevé avec pondération aléatoire)
- 5 picks par équipe, un par rôle, parmi les champions disponibles pour ce rôle
- Aucun doublon : un champion banni ne peut pas être pické, pas de champion commun entre les deux équipes (RG-22)
- Facteur aléatoire ±3% appliqué au score final pour éviter que le winrate seul détermine le gagnant (RG-26)
- PLAYER_STATS générées pour chaque joueur après chaque game (kills, deaths, assists, cs, vision_score, damages) (RG-27)

**Paiement Stripe**
- Tournoi publié uniquement après confirmation Stripe (statut "succeeded") (RG-28)
- Remboursement automatique via Stripe Refund si annulation avant lancement (RG-30)
- Le cashprize est affiché à titre informatif seulement, non géré par la plateforme (RG-31)

**Elo**
- Elo initial : 1000 par équipe (RG-33)
- Recalculé après chaque match (système Elo standard, K-factor = 32) (RG-32)
- L'historique ELO_HISTORY est immuable (RG-34)

---

## Endpoints API principaux

### Auth
```
POST   /api/auth/register        Inscription
POST   /api/auth/login           Connexion → JWT
POST   /api/auth/logout          Déconnexion
POST   /api/auth/refresh         Refresh token
```

### Profil joueur
```
POST   /api/profile              Créer profil LoL (riot_id + player_role)
GET    /api/profile/:userId      Voir profil public
PUT    /api/profile              Modifier son profil
```

### Équipes
```
POST   /api/teams                Créer une équipe
GET    /api/teams                Lister équipes en recrutement
GET    /api/teams/:teamId        Détail d'une équipe
POST   /api/teams/:teamId/invite Inviter un joueur (capitaine)
POST   /api/teams/:teamId/join   Envoyer une demande de rejoindre
GET    /api/teams/:teamId/requests  Voir les demandes entrantes (capitaine)
PUT    /api/teams/requests/:requestId  Accepter / refuser une demande
DELETE /api/teams/:teamId/members/:userId  Expulser un joueur (capitaine)
```

### Tournois
```
POST   /api/tournaments          Créer un tournoi (→ Stripe Checkout)
GET    /api/tournaments          Lister les tournois (filtres: statut, cashprize)
GET    /api/tournaments/:id      Détail + bracket
POST   /api/tournaments/:id/register  Inscrire une équipe
POST   /api/tournaments/:id/start     Lancer le tournoi (organisateur)
DELETE /api/tournaments/:id      Annuler le tournoi (→ Stripe Refund)
```

### Matchs & Draft
```
GET    /api/matches/:matchId           Détail d'un match (bracket position, games)
POST   /api/matches/:matchId/simulate  Lancer la simulation d'une game
GET    /api/games/:gameId              Détail d'une game (draft + stats joueurs)
```

### Joueurs (recrutement)
```
GET    /api/players              Rechercher joueurs (filtres: role, elo, kda, cs)
POST   /api/favorites/:playerId  Ajouter aux favoris
DELETE /api/favorites/:playerId  Retirer des favoris
GET    /api/favorites            Voir sa liste de favoris
```

### Stripe webhooks
```
POST   /api/webhooks/stripe      Webhook Stripe (payment_intent.succeeded, etc.)
```

---

## Schéma base de données (tables principales)

```sql
-- Utilisateurs et profils
users (id, username, email, password_hash, role, created_at)
profil_players (id, user_id FK, riot_id UNIQUE)
profil_player_lol (id, profil_player_id FK, player_role)

-- Équipes
teams (id, name, tag UNIQUE, elo_rating DEFAULT 1000, leader_id FK, created_at)
team_members (id, team_id FK, user_id FK, joined_at)
team_join_requests (id, team_id FK, user_id FK, type, statut)

-- Tournois
tournaments (id, name, tournament_format, match_format, statut,
             max_teams, start_time, end_time, cashprize,
             inscription_price, organizer_id FK, created_at)
inscriptions (id, team_id FK, tournament_id FK, statut, date_inscription)

-- Matchs et games
matches (id, tournament_id FK, round, bracket_position, format, statut)
equip_matches (id, match_id FK, team_id FK)
games (id, match_id FK, game_number, winner_team_id FK, duration, statut)

-- Draft
picks_bans (id, game_id FK, team_id FK, champion_id FK, type, order, phase)
champions (id, name, slug, image_url)
player_stats (id, game_id FK, user_id FK, champion_id FK,
              kills, deaths, assists, cs, vision_score, damages)

-- Elo et favoris
elo_history (id, team_id FK, rating_before, rating_after, created_at)
favorites (id, user_id FK, player_id FK, created_at)
```

---

## Redis — structure des clés

```
riot:champions:all              → Liste complète des champions (TTL 6h)
riot:winrates:{patch}:{role}    → Winrates par rôle et patch (TTL 6h)
draft:session:{matchId}:{gameN} → État draft en cours (TTL 30min)
session:{userId}                → Session utilisateur
```

---

## Simulation de draft — logique métier

Le service `DraftService` dans `backend/src/services/draftService.js` suit cet algorithme :

1. Récupérer tous les champions depuis Redis (ou appel API Riot + Data Dragon si cache vide)
2. Générer les bans (5 par équipe) : sélection pondérée par winrate parmi les top champions du patch
3. Générer les picks (5 par équipe) : un pick par rôle, sélection pondérée par winrate parmi les champions disponibles pour ce rôle, non banni, non déjà pické
4. Calculer le score : `score = moyenne(winrates picks) ± random(0, 3)`
5. Déterminer le gagnant : équipe avec le score le plus élevé
6. Générer les PLAYER_STATS pour chaque joueur (valeurs simulées cohérentes avec le résultat)
7. Persister en base : picks_bans, games, player_stats
8. Mettre à jour l'elo des deux équipes si le match est terminé

---

## Pipeline CI/CD

Le fichier `.github/workflows/ci.yml` exécute à chaque push sur `main` et `develop` :

1. Lint (ESLint frontend + backend)
2. Tests unitaires backend (`npm test`)
3. Tests d'intégration API
4. Build Docker frontend et backend
5. (Optionnel) Déploiement staging

---

## Conventions Git

Branches : `main` (production), `develop` (intégration), `feature/nom`, `fix/nom`

Commits conventionnels :
```
feat: ajout simulation draft BO3
fix: correction calcul elo négatif
docs: mise à jour README
test: ajout tests unitaires DraftService
chore: configuration GitHub Actions
refactor: extraction logique cache Redis
```

---

## Tests

```bash
# Depuis le dossier backend/
npm test                    # Tests unitaires (Jest)
npm run test:integration    # Tests d'intégration API
npm run test:coverage       # Rapport de couverture

# Tests E2E (depuis tests/)
npx playwright test         # Parcours utilisateur principaux
```

Couverture minimale visée : 70% sur la logique métier (services/).

---

## Documentation API

La documentation Swagger est disponible à l'adresse suivante une fois le backend lancé :

```
http://localhost:3000/docs
```

---

## Contexte projet

- Formation : CDA RNCP 37873 — La Plateforme, Marseille
- Titre visé : Concepteur Développeur d'Applications
- Durée : 7 semaines (4 étapes)
- Équipe : 3 personnes
- Rendu final : juin/juillet 2026

Ce projet couvre 100% des compétences du référentiel réparties sur 3 blocs : développement d'une application sécurisée (Bloc 1), conception et développement en couches (Bloc 2), préparation du déploiement (Bloc 3).
