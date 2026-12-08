# Work log

Record the decisions that shaped your solution, and why you made them. Pick real choices you had to weigh, not every small step. Judges and reviewers read this alongside your code, demo and agent files.

## Linking decisions to your git history

Every decision must be traceable in your commits:
1. **Give each decision an ID**: `D1`, `D2`, `D3`, and so on.
2. **Log it when you make it** in this file in the same commit as (or before) the first code carrying it out.
3. **Tag every commit that carries the decision out** with `Decision: Dx` on the last line of the commit message.

## About your build

| | |
|---|---|
| Stack you built in | TypeScript (Node.js) |
| Interface (API, CLI, UI, other) | Web UI (React + Vite + Tailwind) + REST API |
| Coding agent(s) and model(s) | Antigravity (Gemini) |
| LLM used in the agent feature | Gemini API (`gemini-3.8-flash`) with deterministic offline fallback |
| Extensions built, if any | AI Project Migration Architect, Dart↔Kotlin Idiom Translator, Dependency Graph, 3-Q Micro-Quiz |

## Decisions

### D1. Build in TypeScript (Node.js) for Close tier while teaching Dart-to-Kotlin

- **When:** day 1
- **Area:** architecture
- **Context:** Proxify dashboard offers `TypeScript (Node.js)` and `Kotlin` under `Close` for `Dart`. We needed to choose which stack to implement the service in to maximize idiomaticity, reliability, and demo breadth.
- **Options considered:** Build backend in `TypeScript (Node.js)` (Fastify + Drizzle + Vite/React); build backend in `Kotlin` (Ktor + Exposed).
- **Choice:** Build the full application in `TypeScript (Node.js)` while making Dart-to-Kotlin learning the core product domain.
- **Why:** Confirmed eligible on Proxify dashboard; shared TypeScript contracts across backend/frontend unlock cleaner idiomatic code, deeper tests, and tie-breaker extensions within the 5-day window.
- **Agent's role:** Agent verified `STACK_TIERS.md` and `README.md` eligibility rules, recommended `TypeScript (Node.js)`, and locked in the stack config.
- **Commits:** `947117a`
- **Looking back:** Strong choice for maximizing code idiomaticity and test coverage.

### D2. Select Fastify + Zod for Node.js/TypeScript backend

- **When:** day 1
- **Area:** architecture
- **Context:** Needed an idiomatic TypeScript backend with strong input/output validation and fast integration testing.
- **Options considered:** Express 4/5; Fastify + `fastify-type-provider-zod`; Hono; NestJS.
- **Choice:** Fastify with Zod type provider and encapsulated route modules.
- **Why:** Native Zod schema validation, Pino logging, and port-free `fastify.inject()` integration tests without NestJS boilerplate.
- **Agent's role:** Agent configured Fastify + shared `@proxygap/shared` Zod schemas across workspaces.
- **Commits:** `c17c2c2`, `b55cd2f`
- **Looking back:** Fastify + shared Zod types caught payload mismatches early and kept integration tests fast.

### D3. Use SQLite (better-sqlite3) + Drizzle ORM for zero-config persistence

- **When:** day 1
- **Area:** data
- **Context:** Judges run the app locally from a fresh clone without Docker, external DB servers, or cloud secrets.
- **Options considered:** SQLite + Drizzle ORM; PostgreSQL; Firebase Firestore; flat JSON file.
- **Choice:** Local SQLite (`better-sqlite3`) + Drizzle ORM with automatic boot seeding and `:memory:` test DBs.
- **Why:** Zero-config local startup, relational integrity for roadmap recalculations, and fast isolated Vitest suites.
- **Agent's role:** Agent designed the normalized Drizzle schema and idempotent `skills.json` seed pipeline.
- **Commits:** `c17c2c2`
- **Looking back:** Boot-time SQLite seeding means zero external setup for reviewers.

### D4. Separate skills.json parent_id categorization from prerequisite edges

- **When:** day 1
- **Area:** domain
- **Context:** `skills.json` (100 nodes) places `Kotlin(124)` under `Android(110)` and leaves `Kotlin` as a single leaf.
- **Options considered:** Treat `parent_id` as prerequisites; replace `skills.json`; keep `skills.json` read-only and layer granular skills, `prerequisite_edges`, and `transfer_bridges`.
- **Choice:** Preserve `skills.json` unchanged and layer pure deterministic `gap-engine` + `path-engine` (Kahn's topological sort + `AdaptationDiff`).
- **Why:** Guarantees Kotlin foundations precede Android while keeping full `skills.json` compatibility and add/remove skill support.
- **Agent's role:** Agent audited all 100 nodes in `skills.json`, implemented the pure engines, and proved the ordering with Vitest.
- **Commits:** `c17c2c2`
- **Looking back:** Separating `parent_id` from prerequisites prevented the `Android -> Kotlin` inversion.

### D5. Hybrid deterministic engine + cached Gemini mentor with offline fallback

- **When:** day 2
- **Area:** agent setup
- **Context:** Pure LLM roadmaps hallucinate prerequisites, while real API calls can hit 429/timeouts during demos.
- **Options considered:** Pure LLM roadmap and chat; deterministic gap/path engines + `@google/genai` mentor with SQLite cache and rule-based fallback.
- **Choice:** Deterministic gap/path engines paired with `gemini-2.5-flash` (10s timeout, 1 retry, Zod validation, cache) and curated Dart-to-Kotlin offline fallback + `simulateAiFailure` toggle.
- **Why:** Guarantees reproducible roadmaps and uninterrupted HTTP 200 UX even when Gemini fails or no key is provided.
- **Agent's role:** Agent built `GeminiLlmProvider`, `MentorService`, offline Kotlin review heuristics, and mocked 429/outage integration tests.
- **Commits:** `104189d`
- **Looking back:** Having an explicit `simulateAiFailure` switch made resilience both unit-testable and demo-ready.

### D6. Accessible React + Tailwind UI with three tie-breaker extensions

- **When:** day 2
- **Area:** interface
- **Context:** Judges verify all 5 core capabilities (including LLM failure handling) and use extensions to break ties.
- **Options considered:** CLI-only interface; minimal dashboard without extensions; React + Vite + Tailwind UI using native `<dialog>`/`<search>`/`<table>` plus 3 focused extensions.
- **Choice:** Four-tab React SPA (`Dashboard & Roadmap`, `Gap Analysis`, `Skill Profile`, `Extensions Lab`) with a native `<dialog>` AI Mentor drawer and one-click `Simulate AI Outage` toggle.
- **Why:** Makes transfer credits, live `AdaptationDiff`, and fallback resilience visually unmistakable in a <=3 minute demo while following modern HTML accessibility standards.
- **Agent's role:** Agent retrieved Modern Web Guidance patterns (`dialog`, `forms`, `accessibility`), built the React components, and verified flows with Vitest + React Testing Library.
- **Commits:** `9eb1c49`
- **Looking back:** Native `<dialog>` and semantic tables kept the UI clean and accessible without extra UI libraries.

### D7. Upgrade UI/UX command center, interactive SVG graph, and free-tier Gemini default

- **When:** day 3
- **Area:** interface, agent setup
- **Context:** Needed stronger visual hierarchy, instant Dart↔Kotlin snippet comparison, an interactive dependency graph, and a current free-tier default model (`gemini-2.5-flash` deprecated).
- **Options considered:** Keep minimal flat cards; redesign hero command center + SVG prerequisite/transfer graph + tactile 1–4 level pills + `gemini-3.8-flash` default + scrubbed `.worklog/session-log.md`.
- **Choice:** Upgraded all four UI views with SVG readiness ring, stacked gap bars, expandable diffs with Copy buttons, interactive SVG graph toggle, expanded RTL tests, and `gemini-3.8-flash` default.
- **Why:** Makes ProxyGap's transfer-first differentiation visually obvious in seconds and works with Google AI Studio's no-card free tier.
- **Agent's role:** Agent retrieved `css-layout` guidance, redesigned components, expanded tests, and scrubbed the exported session log.
- **Commits:** `7ca20b9`
- **Looking back:** Visual clarity and interactive graph inspection dramatically improved the demo flow.

### D8. Fix Vite browserslist sandbox lookup, tighten offline review, and add user guide

- **When:** day 3
- **Area:** tooling, testing, documentation
- **Context:** Live browser inspection revealed `browserslist` walking past the workspace (`EPERM`), stale `coach` flash in the drawer, `// TODO` starter code passing offline review, and the need for complete feature docs and a demo reset button.
- **Options considered:** Patch only Vite; fix Vite (`browserslist` + `babelrc: false`), add `// TODO` rejection, add `POST /api/v1/profiles/:id/reset`, and write `docs/USER_GUIDE.md`.
- **Choice:** Shipped all four fixes alongside automated tests for `// TODO` rejection and profile reset.
- **Why:** Ensures reliable local startup for judges, accurate offline code reviews, one-click demo resets, and clear feature documentation.
- **Agent's role:** Agent inspected Chrome DevTools video recordings, identified and fixed the bugs, and verified with `npm run build && npm test`.
- **Commits:** `310076d`
- **Looking back:** Live browser recordings caught subtle UX and heuristic bugs unit mocks alone missed.

### D9. Add AI Project Migration Architect, animated loading states, and code-review presets

- **When:** day 3
- **Area:** agent setup, interface
- **Context:** Needed a standout AI project-goal capability (per `README.md`: "a role, a project or a new stack"), smooth animated loading telemetry while Gemini responds, and 1-click code review presets for demo reliability.
- **Options considered:** Static loading text; shared `AiThinkingPanel` shimmer + `POST /api/v1/extensions/architect` (Gemini + deterministic keyword fallback) + Mentor code-review presets.
- **Choice:** Built AI Project Architect (grounded strictly in `skills.json` + Kotlin catalog IDs via Zod) feeding deterministic `gap-engine`/`path-engine`, plus `AiThinkingPanel` and review presets.
- **Why:** Combines natural-language AI project scoping with explainable deterministic roadmaps and engaging visual loading feedback.
- **Agent's role:** Agent implemented `/extensions/architect`, shared `AiThinkingPanel`, UI presets, and unit/integration tests.
- **Commits:** `fd5ed8a`, `252668b`, `0c25fec`
- **Looking back:** Adding rubric-driven `StructuredReview` and 1-click presets made both live Gemini and offline code reviews far clearer.

### D10. Add predev/pretest shared build hooks and final UX/submission audit

- **When:** day 5
- **Area:** tooling, interface
- **Context:** Fresh-clone judges running `npm install && npm run dev` (or `npm test`) directly would fail if `@proxygap/shared` had not been built into `dist/` yet; also needed a 1-click buggy `CartItem` review preset and SVG graph legend.
- **Options considered:** Document manual `npm run build` first; add `predev`/`pretest`/`pretypecheck` lifecycle hooks at root `package.json`.
- **Choice:** Added `predev`/`pretest`/`pretypecheck` hooks building `@proxygap/shared` automatically, added `Try Buggy CartItem (0..size)` preset and SVG legend, and refreshed scrubbed `.worklog/session-log.md`.
- **Why:** Guarantees zero-friction startup from a clean clone and makes the interactive graph and code review audit effortless to demo.
- **Agent's role:** Agent audited fresh-clone lifecycle, secret/path hygiene, and commit trailers before final video recording.
- **Commits:** *(tagged `Decision: D10`)*
- **Looking back:** Automating workspace build preconditions eliminates setup surprises for reviewers.
