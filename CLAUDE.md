# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**KImchi AI MES** — AI-specialized Smart Factory MES (Manufacturing Execution System) for 평창꽃순이김치 (Pyeongchang Flower-Soon Kimchi). Manages kimchi manufacturing operations including ingredient inspection, inventory, production, quality control, and shipment.

**Status:** Design phase (April 2026). Convention and design documents completed; implementation not yet started.

## Development Methodology

This project uses **bkit PDCA** at the **Dynamic level** (fullstack with backend/database).

- PDCA phases: Plan → Design → Do → Analyze (≥90% gap match) → Report
- Start any new feature with `/pdca plan {feature}` before implementation
- After implementation, run gap analysis with `/pdca analyze {feature}`
- Design docs go in `docs/02-design/`; plan docs in `docs/01-plan/`

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 (App Router) + TypeScript + Tailwind CSS + shadcn/ui |
| Backend API | Node.js + Express.js + TypeScript (port 4000) |
| AI Agent Service | Python FastAPI (port 8000) |
| Primary DB | PostgreSQL 16 (local install) |
| Cache / Realtime | Redis 7 (local — WSL2 or Memurai) |
| Time-series metrics | InfluxDB v2 (local, optional) |
| Package Manager | pnpm (monorepo workspace) |

## Local Development Setup

### Prerequisites

1. Node.js 20 LTS + pnpm
2. Python 3.11+ (for ai-service)
3. PostgreSQL 16 (local install — see below)
4. Redis (WSL2 or Memurai — optional for early dev)

### PostgreSQL Setup (Windows)

```powershell
# After installing PostgreSQL 16 from postgresql.org
psql -U postgres
```

```sql
CREATE USER kkotsuni WITH PASSWORD 'your_password_here';
CREATE DATABASE kkotsuni_mes OWNER kkotsuni;
GRANT ALL PRIVILEGES ON DATABASE kkotsuni_mes TO kkotsuni;
\q
```

### Environment Variables

```bash
cp .env.example .env
# Edit .env with actual values (DATABASE_URL, JWT_SECRET, etc.)
```

### DB Migration

```bash
cd backend
node src/db/migrate.js
# or: pnpm migrate
```

## Development Commands

```bash
# ── Backend (Node.js Express, Port 4000) ──
cd backend
pnpm install
pnpm dev

# ── Frontend (Next.js, Port 3000) ──
cd frontend
pnpm install
pnpm dev

# ── AI Service (FastAPI, Port 8000) ──
cd ai-service
python -m venv .venv
.venv\Scripts\activate       # Windows PowerShell
pip install -r requirements-dev.txt
uvicorn app.main:app --reload --port 8000

# ── Run all from root (pnpm workspace) ──
pnpm dev          # runs backend + frontend concurrently
```

## Project Structure

```
KImchi_AI_MES/
├── frontend/           # Next.js 14 App Router
│   └── src/
│       ├── app/        # Route groups: (auth)/, (mes)/
│       ├── components/ # ui/, charts/, domain/, layout/
│       ├── features/   # Per-module: hooks/api/types/components
│       ├── lib/        # api-client, query-client, websocket
│       ├── stores/     # Zustand stores (useAuthStore, etc.)
│       └── types/      # Shared TypeScript types
├── backend/            # Node.js Express
│   └── src/
│       ├── api/v1/     # 11 modules: controller/service/repository/validator/routes
│       ├── middlewares/ # auth, rbac, error, logger, rateLimit
│       ├── services/   # aiClient, mqtt, notification, websocket
│       ├── domain/     # entities, rules
│       └── config/     # database, redis, influxdb, env
├── ai-service/         # Python FastAPI
│   └── app/
│       ├── api/v1/endpoints/  # anomaly, quality, production, chat
│       ├── models/     # ML models
│       ├── services/   # business logic
│       └── schemas/    # Pydantic schemas
├── database/
│   └── migrations/     # V1__init_schema.sql, V2__seed_master_data.sql
├── docs/               # PDCA documents
└── mockup/             # HTML mockups (Phase 3)
```

## API Modules (11 Total)

| Module | Path | Description |
|--------|------|-------------|
| Authentication | `/api/v1/auth` | JWT login/refresh/logout |
| Master Data | `/api/v1/master` | Items, suppliers, process codes |
| Incoming Inspection | `/api/v1/incoming` | Material receiving & inspection |
| Inventory | `/api/v1/inventory` | Stock management |
| Production | `/api/v1/production` | Production orders & LOT tracking |
| Quality Control | `/api/v1/quality` | pH, salinity, HACCP inspections |
| Shipment | `/api/v1/shipment` | Outbound order management |
| Reports | `/api/v1/reports` | Daily/monthly reports |
| AI Agent | `/api/v1/ai` | FastAPI proxy — anomaly detection |
| Users | `/api/v1/users` | User & role management |
| Dashboard | `/api/v1/dashboard` | KPI aggregations |

## LOT Number Format

```
KK-YYYYMMDD-{ITEM_CODE}-{NNN}
Example: KK-20260424-CABBAGE-001
```

## Key Business Domain

- **원부자재** — Raw materials / ingredients
- **입고검사** — Incoming inspection (LOT 생성 시점)
- **재고관리** — Inventory management
- **생산실적** — Production results
- **품질검사** — Quality inspection (pH 4.2–4.8, 염도 1.5–3.0%)
- **출하관리** — Shipment management
- **AI 이상감지** — Sensor anomaly detection via FastAPI

## Design Documents

- Convention & Project Structure: `docs/02-design/features/convention.design.md`
- Architecture: `docs/02-design/architecture.md`
- Design System: `docs/02-design/design-system.md`
- Mockup Spec: `docs/02-design/mockup-spec.md`
- Visualization Spec: `docs/02-design/visualization-spec.md`

## Reference

Business plan: `2. [사업계획서] ... 평창꽃순이김치_20260423_v0.95.pdf`
