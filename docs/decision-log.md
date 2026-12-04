# Work log (Planning Seed — Mirror to `.worklog/README.md` During Implementation)

> **Note:** Per hackathon instructions, [`.worklog/README.md`](../.worklog/README.md) is preserved untouched during planning. When implementation begins in the submission repository, copy these entries incrementally into `.worklog/README.md` alongside their corresponding commits (keeping `.worklog/README.md` strictly **under 200 lines** and removing the starter example block).

## About your build

| | |
|---|---|
| Stack you built in | *(Confirm on Proxify dashboard: `TypeScript (Node.js)` or `Kotlin`)* |
| Interface (API, CLI, UI, other) | Web UI (React + Vite + Tailwind) + REST API |
| Coding agent(s) and model(s) | Antigravity (Gemini) |
| LLM used in the agent feature | Gemini API (`gemini-2.5-flash`) with deterministic fallback |
| Extensions built, if any | *(Update when M6 completes)* |

## Decisions

### D1. Confirm build stack against hackathon distance-tier rules

- **When:** day 1
- **Area:** architecture
- **Context:** Initial concept targeted teaching Kotlin to a Dart dev while building in Node.js + TypeScript, but `README.md` discards solutions not built in an assigned stack from `STACK_TIERS.md`.
- **Options considered:** Build backend in `TypeScript (Node.js)` (eligible only if Proxify dashboard assigns `Dart -> Close -> TypeScript (Node.js)`); build backend in `Kotlin` (Ktor) if dashboard assigns `Kotlin`.
- **Choice:** Gate M1 on Proxify dashboard verification; default plan uses Fastify (`TypeScript (Node.js)`) with a full Ktor (`Kotlin`) contingency spec behind the same `/api/v1` contract.
- **Why:** Prevents automatic disqualification while keeping UI, gap engine design, and demo flow identical.
- **Agent's role:** Agent inspected `README.md` and `STACK_TIERS.md`, surfaced the potential conflict, and documented both compliant paths.
- **Commits:** *(filled on Day 1)*
- **Looking back:** *(filled before submit)*

### D2. Select Fastify + Zod over Express or NestJS for Node.js backend

- **When:** day 1
- **Area:** architecture
- **Context:** Needed a lightweight, idiomatic TypeScript backend with strong validation and fast integration testing.
- **Options considered:** Express 4/5; Fastify + Zod; Hono; NestJS.
- **Choice:** Fastify with `fastify-type-provider-zod` (or Ktor + `kotlinx.serialization` under Kotlin contingency).
- **Why:** Native schema validation, structured Pino logs, and port-free `fastify.inject()` tests give high code idiomaticity without NestJS boilerplate.
- **Agent's role:** Agent evaluated four frameworks on TypeScript ergonomics, testing speed, and hackathon scope.
- **Commits:** *(filled on Day 1)*
- **Looking back:** *(filled before submit)*

### D3. Use SQLite (`better-sqlite3`) + Drizzle ORM instead of Firestore or Postgres

- **When:** day 1
- **Area:** data
- **Context:** Judges run the service locally from a fresh clone without cloud credentials or external containers.
- **Options considered:** SQLite + Drizzle ORM; PostgreSQL (Docker); Firebase Firestore; flat JSON file.
- **Choice:** Local SQLite (`better-sqlite3`) with Drizzle ORM and automatic boot seeding.
- **Why:** Zero-config local startup, relational integrity for roadmap recalculations, and instant `:memory:` DBs for Vitest tests, with zero secret setup.
- **Agent's role:** Agent designed the normalized schema and verified zero-credential boot constraints.
- **Commits:** *(filled on Day 1)*
- **Looking back:** *(filled before submit)*

### D4. Separate `skills.json` taxonomy `parent_id` from prerequisite edges

- **When:** day 1
- **Area:** domain
- **Context:** `skills.json` (100 nodes) uses `parent_id` for grouping (e.g., `Android -> Kotlin`), which inverts real learning order, and treats `Kotlin` as a single leaf.
- **Options considered:** Follow `parent_id` directly as prerequisites; replace `skills.json`; keep `skills.json` read-only and layer granular skills + `prerequisite_edges` + `transfer_bridges`.
- **Choice:** Keep `skills.json` untouched and layer explicit prerequisite edges, Dart->Kotlin transfer credits, and add/remove custom skills on top.
- **Why:** Preserves full compatibility with the hackathon graph while producing accurate, explainable learning paths.
- **Agent's role:** Agent analyzed all 100 nodes of `skills.json` (40 roots, max depth 3, 0 broken parents) and spotted the `Android -> Kotlin` inversion.
- **Commits:** *(filled on Day 1–2)*
- **Looking back:** *(filled before submit)*

### D5. Deterministic gap/path engine + Gemini mentor with offline fallback

- **When:** day 2
- **Area:** agent setup
- **Context:** Pure LLM roadmaps hallucinate prerequisites and fail when API calls error; judges explicitly score LLM failure handling.
- **Options considered:** Pure LLM roadmap & chat; deterministic gap/topological engine + cached Gemini mentor with rule-based fallback.
- **Choice:** Deterministic `gap-engine` and `path-engine` paired with `@google/genai` (timeout, 1 retry, Zod validation, SQLite cache) and curated Dart->Kotlin offline fallback + demo outage toggle.
- **Why:** Guarantees fast, explainable, unit-tested roadmaps and uninterrupted UX even with missing/failing API keys.
- **Agent's role:** Agent designed the resilience pipeline and structured JSON fallback contracts.
- **Commits:** *(filled on Day 3)*
- **Looking back:** *(filled before submit)*
