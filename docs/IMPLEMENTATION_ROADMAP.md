# Implementation Roadmap — ProxyGap

Aligned to the 5-day hackathon window ending **Wed 9 Dec, 09:00 CET**.
**Core principle:** Reach a working end-to-end vertical slice by Milestone 3 (Day 2), harden AI resilience & progress adaptation by Milestone 5 (Day 4), and reserve Day 4–5 for Extensions, testing, log scrubbing, and the 3-minute demo video.

---

## Milestone Summary & Priority Order

| Milestone | Target Day | Scope | Status Gate |
|---|---|---|---|
| **M0: Stack Gate & Repo Init** | Day 1 | Confirm Proxify dashboard stack, create public repo, commit starter files + `AGENTS.md`/`GEMINI.md`. | **Mandatory Gate** |
| **M1: Monorepo, DB & `skills.json` Seeding** | Day 1 | Workspaces, SQLite + Drizzle schema, Fastify health endpoint, read-only `skills.json` + Dart->Kotlin overlay seed. | Foundation |
| **M2: Deterministic Gap & Path Engine** | Day 1–2 | Pure `gap-engine.ts` + `path-engine.ts` (topological sort + `AdaptationDiff`) + unit tests. | **Core Cap 2 & 3** |
| **M3: Core API & MVP Frontend Shell** | Day 2–3 | Profile, Gap Matrix, Add/Remove Skills, Adaptive Roadmap UI, Step Completion, Goal Switcher. | **MVP Vertical Slice (Caps 1–4)** |
| **M4: Gemini AI Mentor & Failure Fallback** | Day 3–4 | `@google/genai` integration, SQLite cache, Zod validation, offline fallback pack, Mentor Drawer UI, Simulate Outage toggle. | **Core Cap 5 (Full MVP Complete!)** |
| **M5: Polish, Hardening & Tests** | Day 4 | Full Vitest integration & RTL tests, error states, `.worklog/README.md` check (<200 lines), `README.md` runbook. | **Submission-Ready MVP** |
| **M6: High-Impact Extensions (Tie-Breakers)** | Day 4–5 | Extension A (Dart↔Kotlin Translator), Extension B (Visual Dependency/Transfer Graph), Extension C (3-Q Diagnostic Quiz). | **Tie-Breaker Edge** |
| **M7: Demo Video & Submission Audit** | Day 5 (before 09:00 CET) | Record <=3 min video, scrub agent session logs, verify clean git history, submit. | **Ship It** |

---

## Detailed Milestones

### M0: Stack Verification & Repository Bootstrap (Day 1)
- **Objective:** Confirm stack eligibility on Proxify dashboard and initialize compliant public repository.
- **Tasks:**
  1. Check Proxify Hackathons dashboard (`TypeScript (Node.js)` vs `Kotlin`).
  2. Create new public Git repository; copy `README.md`, `STACK_TIERS.md`, `skills.json`, `.worklog/README.md` unchanged.
  3. Add `.gitignore` (ignore `.env`, `node_modules`, `data/*.db`, `dist`), `.env.example`, `AGENTS.md`, `GEMINI.md`, and initialize `.worklog/README.md` (`D1`).
- **Deliverables:** Clean public repo with initial post-kickoff commits and `Decision: D1` trailer.
- **Acceptance Criteria:** `git log --oneline -- .worklog/README.md` tracks `D1`; zero secrets committed.

### M1: Monorepo, Database & Taxonomy Seed (Day 1)
- **Objective:** Stand up typed TypeScript workspace (`shared`, `backend`, `frontend`) with Fastify + SQLite.
- **Technical Tasks:**
  - Configure `package.json` workspaces, shared `tsconfig`, ESLint/Prettier config (`D2`), and Vitest config.
  - Implement Drizzle SQLite schema (`skills`, `prerequisite_edges`, `transfer_bridges`, `profiles`, `profile_skills`, `goals`, `goal_skills`, `roadmap_steps`, `mentor_cache`).
  - Write idempotent seed script loading all 100 `skills.json` items + 6 granular Kotlin concepts + Dart->Kotlin transfer bridges + 2 preset goals (`Kotlin Developer` & `Kotlin Android Developer`) + realistic Dart/Flutter developer profile.
  - Expose `GET /api/v1/health` and `GET /api/v1/skills`.
- **Deliverables:** Running Fastify server + Vite frontend skeleton + seeded `proxygap.db`.
- **Acceptance Criteria & Tests:** Vitest verifies all 100 `skills.json` nodes load cleanly with 0 broken `parent_id`s and idempotent re-seeding.

### M2: Deterministic Skill Gap & Learning Path Engine (Day 1–2)
- **Objective:** Build and prove the explainable gap-analysis and topological roadmap engine.
- **Features:** Gap scoring with transfer credits, category-vs-prerequisite separation, topological wave ordering, `AdaptationDiff` calculation.
- **Technical Tasks:**
  - Implement pure `analyzeGaps()` in `backend/src/domain/gap-engine.ts`.
  - Implement pure `generateRoadmap()` & `diffRoadmaps()` in `backend/src/domain/path-engine.ts`.
  - Ensure `Kotlin` foundations precede `Android (110)` / `Spring Boot (80)` despite `skills.json` listing `Android -> Kotlin`.
- **Dependencies:** M1.
- **Acceptance Criteria & Tests:** Comprehensive Vitest unit suite testing:
  1. Dart expert still gets Kotlin gaps (never falsely marked mastered).
  2. Transfer credits reduce estimated hours deterministically.
  3. `Android -> Kotlin` inversion is corrected by `prerequisite_edges`.
  4. Switching goals preserves completed steps and outputs accurate `AdaptationDiff`.

### M3: Core API Endpoints & End-to-End MVP UI (Day 2–3)
- **Objective:** Deliver Capabilities 1–4 working end-to-end in the browser.
- **Features:**
  - Dashboard (readiness %, hours saved, Up Next card, Goal Switcher, Adaptation banner).
  - Skill Profile editor (Dart/Flutter preset, searchable `skills.json` picker, proficiency `0–4`, add/remove skills).
  - Gap Analysis Matrix (`Covered`, `Quick Bridge`, `Adaptable`, `Net-New Gap` + inline add/remove goal skills).
  - Adaptive Roadmap (wave cards, status badges, "Mark Complete", live diff highlight).
- **Technical Tasks:**
  - Build Fastify routes for `/profiles`, `/goals`, `/gap-analysis`, `/roadmap`.
  - Build React + Tailwind UI pages with clean navigation and shared Zod types.
- **Dependencies:** M2.
- **Acceptance Criteria & Tests:**
  - `fastify.inject()` tests covering profile updates, adding/removing goal skills, completing steps, and goal switching.
  - React Testing Library tests verifying skill addition, gap filtering, and roadmap step completion updates the UI.

### M4: Gemini AI Mentor & Failure-Resilient Fallback (Day 3–4)
- **Objective:** Deliver Capability 5 (AI Mentor + verified graceful failure handling).
- **Features:**
  - Contrastive Dart↔Kotlin concept explainer (`Mental Model Anchor`, `Side-by-Side Code`, `Dart Trap Warnings`).
  - Adaptive micro-exercise generator + AI code reviewer.
  - SQLite caching + `Simulate AI Outage` toggle + automatic deterministic fallback on API failure/timeout/invalid JSON.
- **Technical Tasks:**
  - Implement `gemini-client.ts` using `@google/genai` with `AbortController` timeout, single transient retry, strict Zod output validation, and error redaction.
  - Author curated Dart->Kotlin offline knowledge pack (`bridges.ts`) covering all seeded Kotlin skills so fallback mode is genuinely helpful, not a stub error.
  - Build Mentor Workspace slide-over drawer in React with status badge (`Gemini Live` | `Cached` | `Offline Fallback Active`).
- **Dependencies:** M3.
- **Acceptance Criteria & Tests:**
  - Integration tests mocking Gemini client to return: (a) valid JSON, (b) HTTP 429, (c) timeout, (d) malformed JSON — asserting HTTP 200 fallback response with `degraded: true` and zero leaked env secrets.

### M5: MVP Hardening, Documentation & Worklog Audit (Day 4)
- **Objective:** Lock in a bug-free, judge-ready MVP before building optional extensions.
- **Tasks:**
  - Verify fresh-clone local startup (`npm install && npm run dev && npm test`).
  - Write clean `README.md` naming build stack, architecture summary, and local run steps.
  - Audit `.worklog/README.md` (<200 lines, example removed, every `Dx` commit linked).
- **Acceptance Criteria:** 100% green `npm test` and typecheck (`tsc --noEmit`), full 5-capability manual walkthrough passes without console errors.

### M6: Tie-Breaker Extensions (Day 4–5, Time-Boxed)
*(Build strictly in priority order; stop at any point if time is tight.)*
1. **Extension A (High Demo Impact):** Live **Dart ↔ Kotlin Code Translator** tab powered by Gemini + deterministic pattern fallback for common Dart idioms (`Future`, `final`, `class`, `?.`/`??`).
2. **Extension B (High Visual Impact):** Interactive **Skill & Dependency Graph** view visually contrasting `skills.json` categories vs real prerequisite & Dart-transfer bridge edges.
3. **Extension C (Nice-to-Have):** 3-question **Quick Diagnostic Quiz** that calibrates starting Kotlin level before roadmap generation.

### M7: Demo Recording & Final Submission (Day 5, before Wed 9 Dec 09:00 CET)
- **Tasks:** Follow [DEMO_STRATEGY.md](./DEMO_STRATEGY.md) to record <=3-minute screen recording, scrub session logs (remove local paths, emails, account IDs), verify no `.env` or secrets anywhere in git history, submit link + stack name on Proxify Hackathons app.

---

## Learning Notes for the Developer (Dart → Kotlin Mental Bridges)

As we build ProxyGap, key concepts appearing in the product domain map directly to your Dart/Flutter knowledge:
- **Dart `String?` / `??` / `?.` → Kotlin `String?` / `?:` / `?.`:** Both use sound null safety; Kotlin adds scope functions like `name?.let { ... }` instead of only `if (name != null)`.
- **Dart `final` / `const` → Kotlin `val` / `const val`:** `val` is single-assignment like `final`; `var` is mutable.
- **Dart `class` + `freezed` → Kotlin `data class` & `sealed class`:** Built into the language without `build_runner` code generation!
- **Dart `Future` / `Stream` → Kotlin `suspend` / `Flow`:** Dart runs on a single-threaded event loop; Kotlin coroutines use structured concurrency (`CoroutineScope`) and can dispatch across thread pools (`Dispatchers.IO`, `Dispatchers.Default`).
- **Node.js/TypeScript vs Kotlin (if Kotlin contingency is triggered):** Fastify route handlers (`async (req, reply) => ...`) map cleanly to Ktor route blocks (`get("/path") { call.respond(...) }`), and Zod schemas map directly to `@Serializable data class` models.
