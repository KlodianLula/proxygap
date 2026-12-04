# Technical Architecture — ProxyGap

> **Stack Compliance Gate:** Per [HACKATHON_ANALYSIS.md](./HACKATHON_ANALYSIS.md), Section 2–7 below detail the requested **Node.js + TypeScript** architecture (valid if your Proxify dashboard assigns `TypeScript (Node.js)` under `Dart -> Close`). Section 8 specifies the **Kotlin + Ktor** contingency architecture if your dashboard requires building directly in `Kotlin`.

---

## 1. Technology Evaluations & Justifications

### 1.1 Backend Framework Evaluation (Node.js + TypeScript)

| Option | Strengths | Weaknesses | Verdict |
|---|---|---|---|
| **Fastify + `fastify-type-provider-zod`** | TypeScript-first schema validation + typed routes, built-in `fastify.inject()` for zero-port integration tests, structured Pino logging, native async error handling, clean plugin encapsulation. | Slightly more setup than Express for custom plugins (minimal). | **Recommended** |
| **Hono (`@hono/node-server`)** | Ultra-lightweight Web Standards API (`Request`/`Response`), tiny footprint, `@hono/zod-validator`, `app.request()` testing. | Smaller Node-specific middleware ecosystem; Pino logging requires custom middleware. | Strong runner-up |
| **Express 4/5** | Familiar, minimal boilerplate. | Weak TypeScript inference on req/res, Express 4 requires manual async error wrappers, no built-in schema validation or `inject()`. | Rejected |
| **NestJS** | Full DI, modules, Swagger decorators. | Heavy boilerplate, slower iteration, overengineered for a 5-day solo hackathon. | Rejected |

**Decision:** **Fastify + Zod** (`D2`). Fastify's encapsulated plugins, strict Zod request/response validation, and `fastify.inject()` make backend code highly idiomatic in TypeScript (Node.js) — directly boosting the judges' code-idiomaticity score.

### 1.2 Database Evaluation

| Option | Strengths | Weaknesses | Verdict |
|---|---|---|---|
| **SQLite (`better-sqlite3`) + Drizzle ORM** | Zero external processes/Docker for judges running locally; ACID transactions for atomic roadmap updates; typed SQL schema; instant `:memory:` DB for Vitest backend tests. | Single-writer concurrency (irrelevant for single-node local hackathon app); native C++ addon build on install (well-supported on macOS/Linux). | **Recommended** |
| **Lowdb / JSON File** | Zero binary dependencies. | No relational joins, manual transaction/corruption risk, weak idiomatic backend signal. | Rejected |
| **PostgreSQL** | Production-grade SQL. | Requires Docker or local Postgres install for judges, adding friction to local evaluation. | Rejected |
| **Firebase / Firestore** | Familiar to developer. | Requires cloud credentials/project config, internet access, and risks credential/setup friction (`README.md` bans secrets in repo). | Rejected |

**Decision:** **SQLite (`better-sqlite3`) + Drizzle ORM** (`D3`). Gives real relational integrity and zero-config local startup (`npm run dev` creates and seeds `data/proxygap.db` automatically).

### 1.3 Testing Stack Evaluation

| Layer | Tooling | Why |
|---|---|---|
| **Frontend** | **Vitest** + **React Testing Library** + `@testing-library/jest-dom` + `jsdom` | Explicitly requested, ultra-fast Vite native runner, tests UI flows and state transitions cleanly. |
| **Backend** | **Vitest** + `fastify.inject()` + SQLite `:memory:` | Single unified test runner (`npm test` across workspaces), true HTTP route + DB integration tests without binding network ports, easy mock/stub injection for Gemini failure tests. |

---

## 2. System Topology & Repository Layout

Keep all hackathon-provided files (`README.md`, `STACK_TIERS.md`, `skills.json`, `.worklog/README.md`) intact at the root of the new submission repo. Organize the app as a clean npm workspaces monorepo:

```text
proxygap/
├── README.md                    # Hackathon + local run guide (updated in submission repo)
├── STACK_TIERS.md               # Original starter file (preserved)
├── skills.json                  # Original 100-skill taxonomy (read-only source of truth)
├── .worklog/README.md           # Official <200-line decision log (updated per commit)
├── AGENTS.md / GEMINI.md        # Agent instructions & project conventions
├── .env.example                 # Template only (GEMINI_API_KEY=, GEMINI_MODEL=, PORT=)
├── package.json                 # npm workspaces: shared, backend, frontend
├── shared/                      # Shared TypeScript types & Zod schemas (single contract)
│   └── src/
│       ├── schemas.ts
│       └── types.ts
├── backend/
│   ├── src/
│   │   ├── app.ts               # Fastify app factory (testable via inject())
│   │   ├── server.ts            # Entrypoint listening on PORT (default 3001)
│   │   ├── config/env.ts        # Safe Zod-validated env loader (never logs secrets)
│   │   ├── db/
│   │   │   ├── schema.ts        # Drizzle SQLite tables
│   │   │   ├── client.ts        # SQLite connection & migration/init
│   │   │   └── seed.ts          # Loads skills.json + Dart->Kotlin overlay + demo profile
│   │   ├── domain/
│   │   │   ├── gap-engine.ts    # Pure deterministic gap calculation & classification
│   │   │   ├── path-engine.ts   # Topological sort + priority scoring + AdaptationDiff
│   │   │   └── bridges.ts       # Curated Dart->Kotlin transfer bridges & fallback pack
│   │   ├── ai/
│   │   │   ├── gemini-client.ts # @google/genai wrapper with timeout, retry, redaction
│   │   │   └── mentor-service.ts# Cache -> Gemini -> Deterministic Fallback orchestrator
│   │   └── routes/              # /health, /skills, /profiles, /goals, /roadmap, /mentor
│   └── tests/                   # Vitest unit + Fastify inject() integration tests
└── frontend/
    ├── src/
    │   ├── api/client.ts        # Typed fetch client against /api/*
    │   ├── components/          # Reusable UI (SkillBadge, GapMatrix, RoadmapWave, MentorDrawer)
    │   ├── pages/               # Dashboard, Profile, GapAnalysis, Roadmap, Extensions
    │   └── App.tsx
    └── tests/                   # Vitest + React Testing Library specs
```

---

## 3. Database Schema (SQLite + Drizzle ORM)

1. **`skills`**
   - `id` (INTEGER PK — preserves `skills.json` IDs `1..1628`; custom skills start at `10000+`)
   - `name` (TEXT NOT NULL)
   - `parent_id` (INTEGER NULL — taxonomy category from `skills.json`)
   - `source` (TEXT `'taxonomy' | 'granular' | 'custom'`)
   - `domain_tag` (TEXT — e.g., `'language'`, `'mobile'`, `'backend'`, `'tooling'`)
   - `base_hours` (REAL DEFAULT 4.0)

2. **`prerequisite_edges`** *(separate from `skills.parent_id` categorization!)*
   - `skill_id` (INTEGER FK -> `skills.id`)
   - `prerequisite_skill_id` (INTEGER FK -> `skills.id`)
   - Composite PK `(skill_id, prerequisite_skill_id)`

3. **`transfer_bridges`**
   - `id` (INTEGER PK)
   - `from_skill_id` (INTEGER FK -> `skills.id`)
   - `to_skill_id` (INTEGER FK -> `skills.id`)
   - `transfer_type` (TEXT `'direct_transfer' | 'adaptable'`)
   - `credit` (REAL — `0.0` to `0.65`)
   - `bridge_summary` (TEXT — e.g., *"Dart sound null safety (`?`, `??`) maps directly to Kotlin (`?`, `?:`, `let`)."*)
   - `dart_snippet` (TEXT)
   - `kotlin_snippet` (TEXT)

4. **`profiles`**
   - `id` (TEXT PK UUID)
   - `name` (TEXT NOT NULL)
   - `primary_stack` (TEXT NOT NULL — e.g., `'Dart'`)
   - `active_goal_id` (TEXT NULL)
   - `simulate_ai_failure` (INTEGER DEFAULT 0 — demo switch for failure testing)
   - `created_at` / `updated_at` (TEXT ISO8601)

5. **`profile_skills`**
   - `profile_id` (TEXT FK)
   - `skill_id` (INTEGER FK)
   - `proficiency` (INTEGER `0..4`)
   - `years_experience` (REAL DEFAULT 0)
   - Composite PK `(profile_id, skill_id)`

6. **`goals`**
   - `id` (TEXT PK)
   - `slug` (TEXT UNIQUE)
   - `title` (TEXT NOT NULL)
   - `target_stack` (TEXT NOT NULL — e.g., `'Kotlin'`)
   - `description` (TEXT)
   - `is_preset` (INTEGER DEFAULT 1)

7. **`goal_skills`**
   - `goal_id` (TEXT FK)
   - `skill_id` (INTEGER FK)
   - `required_level` (INTEGER `1..4`)
   - `priority_weight` (REAL DEFAULT 1.0)
   - `is_custom_added` (INTEGER DEFAULT 0)
   - Composite PK `(goal_id, skill_id)`

8. **`roadmap_steps`**
   - `id` (TEXT PK)
   - `profile_id` (TEXT FK)
   - `goal_id` (TEXT FK)
   - `skill_id` (INTEGER FK)
   - `wave` (INTEGER — topological depth `1..N`)
   - `order_index` (INTEGER)
   - `status` (TEXT `'locked' | 'ready' | 'in_progress' | 'completed'`)
   - `classification` (TEXT `'covered' | 'direct_transfer' | 'adaptable' | 'net_new'`)
   - `raw_gap` (REAL)
   - `transfer_credit` (REAL)
   - `effective_gap` (REAL)
   - `estimated_hours` (REAL)
   - `completed_at` (TEXT NULL)

9. **`mentor_cache` & `mentor_interactions`**
   - Stores cached structured briefings keyed by `(skill_id, primary_stack, target_stack, mode, proficiency)` + history of user exercises & code review feedback.

---

## 4. REST API Contract (`/api/v1`)

All endpoints validate input/output with Zod and return structured JSON errors (`{ error: { code, message, details } }`).

| Method & Path | Purpose | Core Capability |
|---|---|---|
| `GET /api/v1/health` | Service + DB + Gemini configuration readiness (boolean `aiConfigured`, never returns keys). | Ops |
| `GET /api/v1/skills` | Full skill catalog (`skills.json` + granular/custom skills) with `parent_id` categories & prerequisite edges. | Gap Analysis |
| `POST /api/v1/skills` | Create a custom skill node so additional skills can be added dynamically. | Gap Analysis |
| `GET /api/v1/profiles/:id` | Fetch developer profile, skills (`0-4`), experience, and active goal. | Skill Profile |
| `PUT /api/v1/profiles/:id/skills` | Upsert or remove skills, levels, and years of experience; triggers roadmap recalculation + returns `AdaptationDiff`. | Skill Profile + Progress |
| `GET /api/v1/goals` | List preset & custom target goals with required skills. | Gap Analysis |
| `POST /api/v1/profiles/:id/goal` | Switch active goal or add/remove skills on the active goal; recalculates roadmap & returns `AdaptationDiff`. | Gap + Progress |
| `GET /api/v1/profiles/:id/gap-analysis` | Returns categorized gaps (`covered`, `direct_transfer`, `adaptable`, `net_new`), readiness %, hours saved via Dart transfer credit. | Gap Analysis |
| `GET /api/v1/profiles/:id/roadmap` | Returns ordered roadmap steps grouped by prerequisite wave, `upNext` step, and last `adaptationDiff`. | Learning Path |
| `POST /api/v1/profiles/:id/roadmap/steps/:stepId/complete` | Marks step complete, bumps proficiency, unlocks downstream steps, returns updated `upNext`. | Progress Check |
| `PATCH /api/v1/profiles/:id/settings` | Toggle `simulateAiFailure` flag for reproducible demo testing of LLM outage handling. | Agent Feature |
| `POST /api/v1/mentor/explain` | Generate/fetch Dart-to-Kotlin contrastive explanation for a skill/step (`live` or `fallback`). | Agent Feature |
| `POST /api/v1/mentor/exercise` | Generate a calibrated Kotlin micro-exercise for a skill/step (`live` or `fallback`). | Agent Feature |
| `POST /api/v1/mentor/review` | Review user's Kotlin code/answer against Dart traps; returns pass/fail, feedback, and optional step completion prompt. | Agent Feature |
| `POST /api/v1/extensions/translate` | *(Extension A)* Translate a Dart snippet to idiomatic Kotlin with line-by-line semantic bridge notes. | Extension |

---

## 5. Pure Domain Engines (Deterministic & Unit-Tested)

### 5.1 `gap-engine.ts`
- Inputs: `profileSkills`, `goalSkills`, `transferBridges`.
- Pure function `analyzeGaps(...)` with zero DB/network side effects:
  - Matches each `goalSkill` against `profileSkills`.
  - Finds highest applicable `transferBridge` from any user skill with `proficiency >= 2`.
  - Computes `rawGap`, `transferCredit`, `effectiveGap`, `classification`, `estimatedHours`, and `hoursSaved`.
  - Guarantees invariant: if `rawGap > 0`, `effectiveGap >= 0.5` (knowing Dart never falsely marks Kotlin as complete).

### 5.2 `path-engine.ts`
- Inputs: `gapItems`, `prerequisiteEdges`, `previousSteps`.
- Runs **Kahn's topological sort** on the active goal's skill subgraph (falling back safely if a user edits custom cyclic edges by breaking the weakest edge and logging a warning).
- Assigns `wave` (1-indexed topological layer) and sorts within each wave by:
  1. `downstreamUnlockCount` DESC (foundations first)
  2. `transferCredit` DESC (Dart quick-wins early)
  3. `effectiveGap * priorityWeight` DESC
- Preserves `completed` status for skills already completed before a goal change, marks steps whose prerequisites are all `completed` (or `covered`) as `ready`, others as `locked`.
- Computes `AdaptationDiff`: `{ preservedCompleted, added, removed, unlocked, reordered, summary }`.

---

## 6. Gemini AI Integration & Failure Resilience

### Resilience Architecture
```text
Mentor Request
   │
   ├─► Check mentor_cache (SQLite) ──► [Hit & !forceRefresh] ──► Return { source: "cache", degraded: false }
   │
   ├─► Check simulateAiFailure || !GEMINI_API_KEY ──► [True] ──► Deterministic Fallback Engine
   │
   └─► Call Gemini (@google/genai, gemini-2.5-flash, 10s AbortSignal, 1 retry on 429/503)
          │
          ├─► Valid Zod-parsed JSON ──► Save to mentor_cache ──► Return { source: "gemini", degraded: false }
          │
          └─► Timeout / 429 / 5xx / Invalid JSON ──► Log sanitized error ──► Deterministic Fallback Engine
                                                                               └─► Return HTTP 200 { source: "fallback", degraded: true, fallbackReason, data }
```

### Why This Excels in Judging
1. **Never crashes the UI:** An LLM outage produces a first-class degraded experience with an explicit amber indicator (`Fallback Mentor Active: <reason>`), not a spinner or 500 error.
2. **Structured JSON enforcement:** Uses Gemini `responseMimeType: "application/json"` + `responseSchema` plus server-side Zod parsing so malformed outputs are caught before reaching React.
3. **Zero secret leakage:** `env.ts` reads `process.env.GEMINI_API_KEY`; error sanitizer strips any potential key/header strings before logging or returning diagnostics.

---

## 7. Security, Validation & Local Deployment

- **Validation:** Every `POST`/`PUT`/`PATCH` body and path param validated via Zod; unknown fields stripped.
- **CORS & Headers:** Fastify CORS restricted to Vite dev origin (`http://localhost:5173`) in dev; single-origin static serving in production build (`npm run build && npm start`).
- **No Secrets:** `.env` gitignored; `.env.example` committed with empty placeholders.
- **Local Run for Judges:**
  ```bash
  cp .env.example .env   # optional: add GEMINI_API_KEY (app still works without it!)
  npm install
  npm run dev            # starts Fastify (:3001) + Vite (:5173) concurrently
  npm test               # runs Vitest across shared, backend, and frontend
  ```

---

## 8. Contingency Architecture: If Hackathon Requires Kotlin Implementation

If your Proxify Hackathons dashboard requires **Kotlin** as the build stack (instead of `TypeScript (Node.js)`):

| Layer | TypeScript (Node.js) Plan | Kotlin Contingency Equivalent |
|---|---|---|
| **Runtime & Build** | Node.js 20+ + npm workspaces | JDK 21 + Gradle (Kotlin DSL `build.gradle.kts`) |
| **Backend Framework** | Fastify + Zod | **Ktor Server** (`ktor-server-netty`, `ContentNegotiation`, `kotlinx.serialization`, `StatusPages`) |
| **Database** | SQLite (`better-sqlite3` + Drizzle) | SQLite (`sqlite-jdbc` + **Exposed** DSL) |
| **Domain Engine** | Pure TS (`gap-engine.ts`, `path-engine.ts`) | Pure Kotlin (`GapEngine.kt`, `PathEngine.kt` with `data class`, `sealed class`, immutable collections) |
| **AI Integration** | `@google/genai` | Ktor `HttpClient` calling Gemini REST `generateContent` endpoint + `kotlinx.serialization` + same Cache & Fallback pattern |
| **Testing** | Vitest + `fastify.inject()` | **JUnit 5 / Kotest** + `testApplication {}` (`ktor-server-test-host`) |
| **Frontend** | React + TypeScript + Vite + Tailwind | Same React + Vite SPA served statically by Ktor (or Ktor Pebble/HTML), talking to identical `/api/v1/*` JSON contract |

Because our API contract, SQLite schema, deterministic gap algorithm, and React UI are decoupled cleanly across `/api/v1/*`, switching the backend to Kotlin (Ktor) only changes `backend/` while preserving 100% of the product design, UX, and demo script.
