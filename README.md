<div align="center">

# 🚀 PrimeTrade Task API

![Node.js](https://img.shields.io/badge/Node.js-20_LTS-339933?logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)
![Express](https://img.shields.io/badge/Express-4.x-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-4169E1?logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-7-DC382D?logo=redis&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-5.x-2D3748?logo=prisma&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

**Production-grade REST API with JWT authentication, refresh token rotation, RBAC, Redis caching, and a React frontend.**

</div>

---

## 🏗️ System Architecture

```mermaid
graph TD
    User((User))
    Store[Browser / LocalStorage]
    
    subgraph "Frontend (Vite + React)"
        UI[React Components]
        Inter[Axios Interceptor]
        Query[TanStack Query]
    end
    
    subgraph "Backend (Express + TS)"
        API[Express API]
        Red[Redis Cache]
        DB[(PostgreSQL)]
        Log[Winston Logger]
    end

    User --> UI
    UI --> Query
    Query --> Inter
    Inter --> API
    
    API <--> Red
    API <--> DB
    API --> Log
    Inter <--> Store
```

## ⚡ Quick Start

```bash
# 1. Clone and navigate
git clone <repo-url> && cd task-api

# 2. Start everything (Postgres, Redis, API, Frontend)
docker-compose up --build

# 3. Seed demo data (in a separate terminal)
docker exec -it taskapi-api npm run seed
```

**That's it.** The entire stack is running:

| Service     | URL                          |
|-------------|------------------------------|
| API         | http://localhost:3000         |
| Swagger UI  | http://localhost:3000/api/docs|
| Frontend    | http://localhost:5173         |
| Health Check| http://localhost:3000/api/v1/health |

---

## 🔐 Demo Credentials

| Role  | Email            | Password   |
|-------|------------------|------------|
| Admin | admin@demo.com   | Admin123!  |
| User  | user@demo.com    | User123!   |

---

## 📋 API Reference

All endpoints are prefixed with `/api/v1`.

### Authentication

| Method | Endpoint           | Auth   | Description                              |
|--------|-------------------|--------|------------------------------------------|
| POST   | `/auth/register`  | None   | Register user; returns token pair        |
| POST   | `/auth/login`     | None   | Login; returns token pair                |
| POST   | `/auth/refresh`   | None   | Rotate refresh token; returns new pair   |
| POST   | `/auth/logout`    | Bearer | Invalidate refresh token; 204            |
| GET    | `/auth/me`        | Bearer | Current user profile                     |

### Tasks

| Method | Endpoint         | Auth   | Description                                  |
|--------|-----------------|--------|----------------------------------------------|
| GET    | `/tasks`        | Bearer | List tasks (paginated); X-Cache header       |
| POST   | `/tasks`        | Bearer | Create task; 201                             |
| GET    | `/tasks/:id`    | Bearer | Get task; ownership check                    |
| PATCH  | `/tasks/:id`    | Bearer | Update task; partial update                  |
| DELETE | `/tasks/:id`    | Bearer | Soft delete; 204                             |

### Admin

| Method | Endpoint              | Auth        | Description                    |
|--------|-----------------------|-------------|--------------------------------|
| GET    | `/admin/users`        | Admin JWT   | List users with task counts    |
| PATCH  | `/admin/users/:id`    | Admin JWT   | Change user role               |

### System

| Method | Endpoint   | Auth | Description                            |
|--------|-----------|------|----------------------------------------|
| GET    | `/health` | None | DB + Redis connectivity status         |

---

## 🔑 Environment Variables

| Variable             | Description                          | Example                                    |
|----------------------|--------------------------------------|--------------------------------------------|
| `DATABASE_URL`       | PostgreSQL connection string         | `postgresql://postgres:password@db:5432/taskdb` |
| `REDIS_URL`          | Redis connection string              | `redis://redis:6379`                       |
| `JWT_ACCESS_SECRET`  | Access token signing key (≥64 chars) | Random 64+ char string                    |
| `JWT_REFRESH_SECRET` | Refresh token signing key (≥64 chars)| Random 64+ char string                    |
| `JWT_ACCESS_EXPIRES` | Access token TTL                     | `15m`                                      |
| `JWT_REFRESH_EXPIRES`| Refresh token TTL                    | `7d`                                       |
| `BCRYPT_SALT_ROUNDS` | bcrypt cost factor                   | `12`                                       |
| `PORT`               | API server port                      | `3000`                                     |
| `NODE_ENV`           | Environment                          | `development`                              |
| `FRONTEND_URL`       | CORS allowed origin                  | `http://localhost:5173`                    |

---

## 🏗️ Project Architecture

```
task-api/
├── docker-compose.yml
├── .env.example
├── backend/
│   ├── Dockerfile
│   ├── prisma/
│   │   ├── schema.prisma        # User + Task models
│   │   └── seed.ts              # Demo data seeder
│   └── src/
│       ├── app.ts               # Express wiring + Swagger
│       ├── server.ts            # HTTP + graceful shutdown
│       ├── config/              # env, prisma, redis singletons
│       ├── modules/
│       │   ├── auth/            # register, login, refresh, logout, me
│       │   ├── tasks/           # CRUD with ownership + caching
│       │   ├── admin/           # user management (ADMIN only)
│       │   └── health/          # DB + Redis health check
│       ├── middlewares/         # authenticate, checkRole, validate, errorHandler
│       ├── services/            # Redis cache service
│       └── utils/               # JWT, hash, response helpers
└── frontend/
    ├── Dockerfile
    └── src/
        ├── api/axios.ts         # Silent refresh interceptor
        ├── contexts/AuthContext  # In-memory token management
        ├── pages/               # Login, Register, Dashboard, Admin
        ├── components/          # TaskCard, TaskForm, Toast, ProtectedRoute
        └── hooks/               # TanStack Query hooks
```

---

## ✅ Top 0.1% Features

- **Refresh token rotation** with SHA-256 hashed storage in PostgreSQL
- **X-Cache: HIT / MISS** response headers on GET /tasks (Redis cache, 60s TTL)
- **Health endpoint** with live DB + Redis ping (`/api/v1/health`)
- **TypeScript strict mode** throughout — no `any` types
- **Rate limiting** on auth endpoints only (100 req/15min per IP)
- **Soft delete** with `deletedAt` timestamp (audit trail)
- **Axios 401 interceptor** for silent token refresh with request queue
- **Zod validation** at middleware layer — controllers receive pre-validated data

---

## 🚀 Scalability & Production Readiness (0.1% Note)

To transition this system to a high-traffic production environment (1M+ DAU), we would implement the following:

1.  **Horizontal Scale-out**: The API is stateless; adding more instances behind a Cloud Load Balancer (AWS ALB / GCP LB) scales the throughput linearly.
2.  **Database Strategy**: Implement **Read Replicas** for `GET` operations and `PgBouncer` for connection pooling to handle high concurrency.
3.  **Advanced Caching**: Move from a single Redis node to a **Redis Cluster** for automatic sharding and failover.
4.  **Async Workers**: Offload heavy computational tasks (e.g., email notifications, report generation) to a background worker tier using a Redis-backed queue like `BullMQ`.
5.  **Observability Tier**: Integrate OpenTelemetry for distributed tracing and Prometheus/Grafana for real-time performance monitoring and alerting.

---

## 📝 License

MIT
