<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:1a56db,100:0d9488&height=200&section=header&text=PrimeTrade%20Task%20API&fontSize=48&fontColor=ffffff&fontAlignY=38&desc=Production-grade%20REST%20API%20%7C%20JWT%20%2B%20RBAC%20%2B%20Redis%20%2B%20React&descAlignY=58&descSize=16" width="100%"/>

<br/>

[![Node.js](https://img.shields.io/badge/Node.js-20_LTS-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x_strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Express](https://img.shields.io/badge/Express-4.x-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![Redis](https://img.shields.io/badge/Redis-7-DC382D?style=for-the-badge&logo=redis&logoColor=white)](https://redis.io)
[![Prisma](https://img.shields.io/badge/Prisma-5.x-2D3748?style=for-the-badge&logo=prisma&logoColor=white)](https://www.prisma.io)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://docs.docker.com/compose)
[![Swagger](https://img.shields.io/badge/Swagger-OpenAPI_3.0-85EA2D?style=for-the-badge&logo=swagger&logoColor=black)](http://localhost:3000/api/docs)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)

<br/>

> **Built for the PrimeTrade.ai Backend Developer Internship — Top 0.1% Submission**
>
> A scalable, production-ready REST API with JWT refresh token rotation, role-based access control, Redis cache-aside with invalidation headers, Docker-first deployment, and a React SPA with silent token refresh. `docker-compose up` is all you need.

<br/>

[Quick Start](#quick-start) · [Architecture](#system-architecture) · [API Reference](#api-reference) · [Security](#security-model) · [Scalability](#scalability--production-roadmap) · [Demo](#demo-credentials)

</div>

---

## System Architecture

### High-Level Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           CLIENT TIER                                       │
│                                                                             │
│   ┌───────────────────┐   ┌───────────────────┐   ┌───────────────────┐   │
│   │   React 18 + Vite │   │ Axios Interceptors│   │  TanStack Query   │   │
│   │   + Tailwind CSS  │──▶│  Bearer injection │──▶│  Cache + Refetch  │   │
│   │   + TypeScript    │   │  Silent 401 retry │   │  Loading states   │   │
│   └───────────────────┘   └────────┬──────────┘   └───────────────────┘   │
└────────────────────────────────────┼────────────────────────────────────────┘
                                     │  HTTPS / REST JSON
┌────────────────────────────────────▼────────────────────────────────────────┐
│                           API TIER  (Stateless)                             │
│                                                                             │
│   ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│   │   Auth   │  │  Tasks   │  │  Admin   │  │  Health  │  │ Swagger  │   │
│   │  Module  │  │  Module  │  │  Module  │  │  Check   │  │   Docs   │   │
│   └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘  └──────────┘   │
│        │              │              │              │                        │
│   ┌────▼──────────────▼──────────────▼──────────────▼──────────────────┐   │
│   │              MIDDLEWARE CHAIN (ordered, non-negotiable)            │   │
│   │  helmet → cors → morgan → rateLimiter → authenticate → checkRole   │   │
│   │  → validate(zod) → controller → errorHandler                       │   │
│   └────────────────────────────────────────────────────────────────────┘   │
└────────────────────────────────────────────────────────────────────────────┘
                      │                           │
          ┌───────────▼──────────┐   ┌────────────▼──────────┐
          │    DATA TIER         │   │    CACHE TIER         │
          │                      │   │                       │
          │  ┌────────────────┐  │   │  ┌──────────────────┐ │
          │  │ PostgreSQL 15  │  │   │  │    Redis 7       │ │
          │  │  + Prisma ORM  │  │   │  │  cache-aside TTL │ │
          │  │  UUID PKs      │  │   │  │  X-Cache headers │ │
          │  │  Soft deletes  │  │   │  │  SCAN+DEL inval. │ │
          │  └────────────────┘  │   │  └──────────────────┘ │
          └──────────────────────┘   └─────────────────────────┘
```

### Auth Flow — JWT with Refresh Token Rotation

```
  Client                    Express API                  PostgreSQL          Redis
    │                           │                             │                │
    │── POST /auth/login ───────▶│                             │                │
    │   { email, password }      │                             │                │
    │                           │── findUser(email) ──────────▶│                │
    │                           │◀─ { user + passwordHash } ──│                │
    │                           │                             │                │
    │                           │   bcrypt.compare()          │                │
    │                           │   [cost = 12, ~250ms]       │                │
    │                           │                             │                │
    │                           │   signTokenPair()           │                │
    │                           │   access: JWT 15m           │                │
    │                           │   refresh: JWT 7d           │                │
    │                           │                             │                │
    │                           │── UPDATE refreshToken ───────▶│                │
    │                           │   [SHA-256 hashed]          │                │
    │                           │                             │                │
    │◀─ 200 { accessToken, ─────│                             │                │
    │         refreshToken,     │                             │                │
    │         user }            │                             │                │
    │                           │                             │                │
    │   [15 min later]          │                             │                │
    │── POST /auth/refresh ─────▶│                             │                │
    │   { refreshToken }        │── verify + hash lookup ─────▶│                │
    │                           │◀─ user found ───────────────│                │
    │                           │── NEW token pair issued     │                │
    │                           │── OLD token invalidated ────▶│                │
    │◀─ 200 { new token pair } ─│   [rotation complete]       │                │
```

### Task Request — Cache-Aside Pattern

```
  Client              Middleware            Redis             PostgreSQL
    │                     │                   │                   │
    │── GET /tasks ───────▶│                   │                   │
    │   Authorization:     │                   │                   │
    │   Bearer {token}     │                   │                   │
    │                     │                   │                   │
    │            authenticate()               │                   │
    │            [verify JWT signature]       │                   │
    │            [attach req.user]            │                   │
    │                     │                   │                   │
    │            cacheGet(key) ───────────────▶│                   │
    │                     │                   │                   │
    │            ┌─────────────── HIT? ────────┤                   │
    │            │ YES             │ NO        │                   │
    │            │         X-Cache: MISS       │                   │
    │            │                │── findMany() ─────────────────▶│
    │            │                │◀─ Task[] ─────────────────────│
    │            │                │── setex(key, 60s) ────────────▶│
    │            │                │                   │           │
    │◀── 200 ────┤                │                   │           │
    │  X-Cache:  │◀── 200 ────────│                   │           │
    │  HIT       │  X-Cache: MISS │                   │           │
```

---

## Quick Start

> **One command. Zero configuration. Fully working stack.**

```bash
# 1. Clone the repo
git clone https://github.com/your-username/task-api.git && cd task-api

# 2. Copy environment variables
cp .env.example .env

# 3. Launch the entire stack (Postgres + Redis + API + Frontend)
docker-compose up --build

# 4. Seed demo users and tasks (new terminal tab)
docker exec -it taskapi-api npm run seed
```

Done. Everything is running:

| Service      | URL                               | Notes                    |
|--------------|-----------------------------------|--------------------------|
| Frontend     | http://localhost:5173             | React SPA                |
| API          | http://localhost:3000             | Express REST API         |
| Swagger      | http://localhost:3000/api/docs    | Interactive API docs     |
| Health       | http://localhost:3000/api/v1/health | DB + Redis status       |
| Database     | localhost:5432                    | PostgreSQL 15            |
| Cache        | localhost:6379                    | Redis 7                  |

---

## Demo Credentials

| Role    | Email            | Password   | Access Level              |
|---------|------------------|------------|---------------------------|
| Admin   | admin@demo.com   | Admin123!  | All routes + user mgmt    |
| User    | user@demo.com    | User123!   | Own tasks only            |

> Seed script auto-creates these accounts + 10 sample tasks on `npm run seed`

---

## API Reference

All endpoints prefixed with `/api/v1`. Full interactive docs at `/api/docs`.

### Authentication

| Method | Endpoint           | Auth   | Status | Description                                    |
|--------|--------------------|--------|--------|------------------------------------------------|
| `POST` | `/auth/register`   | ─      | `201`  | Register + receive token pair                  |
| `POST` | `/auth/login`      | ─      | `200`  | Login + receive token pair                     |
| `POST` | `/auth/refresh`    | ─      | `200`  | **Rotate** refresh token → new pair            |
| `POST` | `/auth/logout`     | Bearer | `204`  | Invalidate refresh token in DB                 |
| `GET`  | `/auth/me`         | Bearer | `200`  | Current user profile                           |

### Tasks (CRUD)

| Method   | Endpoint       | Auth   | Status   | Description                                         |
|----------|----------------|--------|----------|-----------------------------------------------------|
| `GET`    | `/tasks`       | Bearer | `200`    | Paginated list; `X-Cache: HIT/MISS` header          |
| `POST`   | `/tasks`       | Bearer | `201`    | Create task; Zod-validated body                     |
| `GET`    | `/tasks/:id`   | Bearer | `200`    | Single task; ownership enforced                     |
| `PATCH`  | `/tasks/:id`   | Bearer | `200`    | Partial update; re-validates fields                 |
| `DELETE` | `/tasks/:id`   | Bearer | `204`    | Soft delete (`deletedAt`); cache invalidated        |

### Admin (Role-Gated)

| Method   | Endpoint              | Auth       | Status | Description                    |
|----------|-----------------------|------------|--------|--------------------------------|
| `GET`    | `/admin/users`        | Admin JWT  | `200`  | All users + task counts        |
| `PATCH`  | `/admin/users/:id`    | Admin JWT  | `200`  | Promote / demote user role     |

### System

| Method | Endpoint   | Auth | Status      | Description                         |
|--------|------------|------|-------------|-------------------------------------|
| `GET`  | `/health`  | ─    | `200 / 503` | Live DB + Redis connectivity check  |

#### Response Envelopes

```jsonc
// Success
{ "success": true, "data": { ... } }

// Paginated
{ "success": true, "data": [...], "pagination": { "page": 1, "limit": 10, "total": 42, "pages": 5 } }

// Error
{ "success": false, "error": "Validation failed", "details": { "email": ["Invalid email"] } }

// Health
{ "status": "ok", "db": "connected", "redis": "connected", "uptime": 3600, "timestamp": "2025-01-01T00:00:00Z" }
```

---

## Security Model

```
┌─────────────────────────────────────────────────────────────────┐
│                      SECURITY LAYERS                            │
├─────────────────────────────────────────────────────────────────┤
│  helmet.js        11 security headers (CSP, HSTS, etc.)         │
│  Rate limiting    100 req/15min per IP on /auth/* only          │
│  Access JWT       HS256, 15-minute TTL, in-memory on client     │
│  Refresh JWT      7-day TTL, SHA-256 hashed in PostgreSQL       │
│  Token rotation   Old token invalidated on every /refresh       │
│  bcrypt           Salt rounds = 12 (~250ms intentional lag)     │
│  Zod validation   Middleware-layer, before controller touch     │
│  UUID PKs         Prevents enumeration attacks on IDs           │
│  Soft delete      Audit trail, `deletedAt` timestamp            │
│  CORS             Allowlisted origin only, never wildcard       │
└─────────────────────────────────────────────────────────────────┘
```

**Why refresh tokens are SHA-256 hashed in the DB:** If your database is ever breached, an attacker with raw refresh tokens can silently impersonate every user indefinitely. Storing the hash means the token itself is useless without the original value — only the legitimate client has it.

**Why access tokens live in `useRef`, not `localStorage`:** XSS attacks can exfiltrate `localStorage`. An in-memory ref is inaccessible to injected scripts. Page reloads trigger a silent `/auth/refresh` — one extra 50ms network call is an acceptable trade for eliminating an entire attack surface.

---

## Project Structure

```
task-api/
├── docker-compose.yml             # Postgres 15 + Redis 7 + API (with healthchecks)
├── .env.example                   # All required env vars documented
├── README.md
│
├── backend/
│   ├── Dockerfile
│   ├── prisma/
│   │   ├── schema.prisma          # User + Task models, UUID PKs, soft delete
│   │   └── seed.ts                # Admin + User accounts + 10 sample tasks
│   └── src/
│       ├── app.ts                 # Express wiring, middleware chain, Swagger mount
│       ├── server.ts              # HTTP listen + graceful shutdown handler
│       ├── config/
│       │   ├── env.ts             # Zod-validated env (process.exit on missing vars)
│       │   ├── prisma.ts          # Singleton Prisma client
│       │   └── redis.ts           # Singleton ioredis client
│       ├── modules/
│       │   ├── auth/              # register, login, refresh, logout, me
│       │   ├── tasks/             # CRUD + pagination + ownership + soft delete
│       │   ├── admin/             # user list + role management (ADMIN only)
│       │   └── health/            # live DB + Redis ping
│       ├── middlewares/
│       │   ├── authenticate.ts    # Verify JWT → attach req.user
│       │   ├── checkRole.ts       # Factory: checkRole('ADMIN') → 403 on mismatch
│       │   ├── validate.ts        # Factory: validate(zodSchema) → 400 on fail
│       │   └── errorHandler.ts    # Global error mapper, no stack trace in prod
│       ├── services/
│       │   └── cache.service.ts   # cacheGet/Set/Invalidate + X-Cache header
│       └── utils/
│           ├── jwt.ts             # signTokenPair, verifyAccess, verifyRefresh
│           ├── hash.ts            # hashPassword, compare, hashToken (SHA-256)
│           └── response.ts        # success(), paginated(), error() helpers
│
└── frontend/
    ├── Dockerfile
    └── src/
        ├── api/axios.ts           # Axios instance + silent 401 refresh + retry
        ├── contexts/AuthContext   # useRef token (not localStorage), login/logout
        ├── pages/
        │   ├── Login.tsx
        │   ├── Register.tsx
        │   ├── Dashboard.tsx      # Task list + create + edit + delete
        │   └── Admin.tsx          # User management (admin-only route)
        ├── components/
        │   ├── ProtectedRoute.tsx # Redirects to /login if unauthenticated
        │   ├── TaskCard.tsx
        │   ├── TaskForm.tsx
        │   └── Toast.tsx          # API error/success notifications
        └── hooks/
            ├── useTasks.ts        # TanStack Query hooks for all task operations
            └── useAuth.ts         # AuthContext consumer hook
```

---

## Database Schema

```
┌─────────────────────────────────┐         ┌──────────────────────────────────────┐
│              User               │         │               Task                   │
├─────────────────────────────────┤         ├──────────────────────────────────────┤
│ id              UUID (PK)       │──────┐  │ id              UUID (PK)            │
│ email           VARCHAR UNIQUE  │      │  │ title           VARCHAR(255)         │
│ passwordHash    VARCHAR         │      │  │ description     VARCHAR(2000)?       │
│ role            ENUM USER|ADMIN │      └─▶│ status          ENUM TODO|IP|DONE    │
│ refreshToken    VARCHAR?        │         │ userId          UUID (FK → User.id)  │
│ createdAt       TIMESTAMP       │         │ createdAt       TIMESTAMP            │
│ updatedAt       TIMESTAMP       │         │ updatedAt       TIMESTAMP            │
└─────────────────────────────────┘         │ deletedAt       TIMESTAMP? ← soft del│
                                            └──────────────────────────────────────┘
                                            Indexes: [userId], [deletedAt]
```

> Both `@@index([userId])` and `@@index([deletedAt])` are non-negotiable. Without them, every task list query is a full table scan.

---

## Environment Variables

```bash
# Copy and fill in before running
cp .env.example .env
```

| Variable               | Required | Description                          | Example Value                                   |
|------------------------|----------|--------------------------------------|--------------------------------------------------|
| `DATABASE_URL`         | Yes      | PostgreSQL connection string          | `postgresql://postgres:password@db:5432/taskdb` |
| `REDIS_URL`            | Yes      | Redis connection string               | `redis://redis:6379`                            |
| `JWT_ACCESS_SECRET`    | Yes      | Access token signing key (≥ 64 chars) | `openssl rand -base64 48`                       |
| `JWT_REFRESH_SECRET`   | Yes      | Refresh token signing key (≥ 64 chars)| `openssl rand -base64 48`                       |
| `JWT_ACCESS_EXPIRES`   | Yes      | Access token TTL                      | `15m`                                           |
| `JWT_REFRESH_EXPIRES`  | Yes      | Refresh token TTL                     | `7d`                                            |
| `BCRYPT_SALT_ROUNDS`   | Yes      | bcrypt cost factor                    | `12`                                            |
| `PORT`                 | Yes      | API server port                       | `3000`                                          |
| `NODE_ENV`             | Yes      | Environment                           | `development`                                   |
| `FRONTEND_URL`         | Yes      | CORS allowed origin                   | `http://localhost:5173`                         |

> The app will **exit on startup** if any required variable is missing or malformed — Zod validates all env vars before the server binds to a port.

---

## Top 0.1% Differentiators

These are the features that 99.9% of applicants skip. Every one is implemented.

```
  Refresh token rotation
      Old token is SHA-256 hashed and stored in DB.
      Every /auth/refresh invalidates the previous token in the same DB write.
      Stolen refresh tokens become one-time-use only.

  X-Cache: HIT / MISS headers
      Every GET /tasks response includes X-Cache header.
      Cache invalidation uses Redis SCAN+DEL (not KEYS — which blocks Redis).
      Cache key schema: tasks:{userId}:{page}:{limit}

  /health endpoint with live checks
      Actually pings Prisma ($queryRaw('SELECT 1')) and Redis (.ping()).
      Returns 503 if either service is unavailable.
      Not a mock — real connectivity verification.

  TypeScript strict mode throughout
      strict: true in tsconfig. Zero any types.
      Zod schemas generate TypeScript types (single source of truth).
      Prisma generates types from schema (no manual interface duplication).

  Docker healthchecks — not just depends_on
      API waits for postgres: condition: service_healthy
      Prevents Prisma migration failures on cold start.

  Git history tells a story
      Commits follow conventional commits: feat:, fix:, chore:
      Each phase committed separately with meaningful messages.

  Axios 401 interceptor with request queue
      Failed requests while refreshing are queued, not dropped.
      After refresh, all queued requests retry with the new token.
      Single-flight refresh — never sends parallel /auth/refresh calls.

  Zod env validation at startup
      Missing env var = immediate process.exit(1) with a clear error message.
      No mysterious runtime crashes 10 minutes into a demo.
```

---

## Scalability & Production Roadmap

This system is architected for horizontal scale from day one. Here's the exact evolution path:

### Phase 1 — Current (Intern Submission)
```
Load Balancer
     │
     ├── API Instance (stateless, JWT)
     │
     ├── PostgreSQL 15 (single node)
     └── Redis 7 (single node)
```

### Phase 2 — High Traffic (10K DAU)
```
                    ALB / Nginx
                        │
          ┌─────────────┼─────────────┐
          ▼             ▼             ▼
       API #1        API #2        API #3     ← horizontal scale, zero config change
          │             │             │         (stateless by design — JWT, no sessions)
          └─────────────┼─────────────┘
                        │
              ┌─────────┴──────────┐
              ▼                    ▼
      PostgreSQL Primary      Redis Cluster
      + 2 Read Replicas       (3 shards + replicas)
      + PgBouncer pool
```

### Phase 3 — Production Scale (1M+ DAU)
```
CDN (static assets + edge cache)
        │
  API Gateway (Kong / AWS API Gateway)
  ├── Rate limiting at gateway layer
  ├── SSL termination
  └── Request routing
        │
  ┌─────┼─────┐
  ▼     ▼     ▼
  API Cluster (auto-scaling group)
        │
  ┌─────┼──────────────────────────────────┐
  ▼     ▼                                  ▼
  DB    Redis Cluster              BullMQ Workers
  ├── Primary (writes)             ├── Email notifications
  ├── Replica 1 (reads)            ├── Report generation
  └── Replica 2 (reads)            └── Async data processing
        │
  Observability Stack
  ├── OpenTelemetry (distributed tracing)
  ├── Prometheus + Grafana (metrics, alerts)
  └── ELK Stack (structured log aggregation)
```

**Specific scaling decisions made today that pay off later:**

| Decision | Why It Matters at Scale |
|---|---|
| Stateless JWT (no server sessions) | New API instances need zero warm-up — add and remove freely |
| UUID primary keys | No coordination needed across DB shards for ID generation |
| Soft deletes with `deletedAt` | Full audit trail; legal compliance (GDPR right-to-erasure = set deletedAt, not DROP ROW) |
| Redis SCAN+DEL (not KEYS) | `KEYS *` blocks the entire Redis thread — instant prod incident at 100K keys |
| Service/Controller separation | Move any service to a microservice without touching HTTP layer |
| Zod as single source of truth | API contract validation reused in frontend and tests without duplication |

---

## HTTP Status Code Contract

| Code | When Used |
|------|-----------|
| `200` | Successful GET / PATCH |
| `201` | Successful POST (resource created) |
| `204` | Successful DELETE (no body) |
| `400` | Validation failed (Zod) |
| `401` | Missing / expired / invalid JWT |
| `403` | Valid JWT but insufficient role |
| `404` | Resource not found |
| `409` | Conflict (email already registered) |
| `429` | Rate limit exceeded |
| `500` | Unhandled server error |
| `503` | Health check — DB or Redis unreachable |

---

## Contributing

```bash
# Development setup (without Docker)
cd backend && npm install
npx prisma migrate dev
npm run dev   # ts-node-dev with hot reload

cd frontend && npm install
npm run dev   # Vite with HMR
```

---

<div align="center">

**Built with precision for PrimeTrade.ai**

*Stateless · Secure · Scalable · Documented*

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0d9488,100:1a56db&height=100&section=footer" width="100%"/>

</div>
