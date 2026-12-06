# GEMINI.md — Antigravity & Gemini Assistant Guide for ProxyGap

Read `AGENTS.md` and `docs/HACKATHON_ANALYSIS.md` before making changes.

---

## Project Summary

**ProxyGap** helps developers transition from their existing stack (**Dart / Flutter**) to a target stack (**Kotlin**) by:
1. Storing their skill profile (`skills.json` + proficiency `0–4` + experience + goal).
2. Computing deterministic skill gaps with transferable concept credits (allowing users to add/remove skills).
3. Generating a prerequisite-ordered learning roadmap (separating `skills.json` categories from real dependencies).
4. Tracking step completion, recommending what comes next, and showing a live `AdaptationDiff` when goals or skills change.
5. Providing a Gemini-powered **Contrastive AI Mentor** (Dart ↔ Kotlin explanations, adaptive exercises, code review) with a verified **offline deterministic fallback** when LLM calls fail.

---

## Planning & Implementation Docs

- [docs/HACKATHON_ANALYSIS.md](./docs/HACKATHON_ANALYSIS.md) — Verified rules, `STACK_TIERS.md` eligibility gate, `skills.json` audit
- [docs/PRODUCT_STRATEGY.md](./docs/PRODUCT_STRATEGY.md) — Differentiation, transfer matrix, UX scope
- [docs/TECHNICAL_ARCHITECTURE.md](./docs/TECHNICAL_ARCHITECTURE.md) — Fastify + SQLite + Drizzle + Vitest + `@google/genai` (plus Kotlin Ktor contingency)
- [docs/IMPLEMENTATION_ROADMAP.md](./docs/IMPLEMENTATION_ROADMAP.md) — Milestones M0–M7
- [docs/RISK_REGISTER.md](./docs/RISK_REGISTER.md) — Risk mitigations & fallbacks
- [docs/DEMO_STRATEGY.md](./docs/DEMO_STRATEGY.md) — 2m45s video flow covering all 5 core capabilities
- [docs/decision-log.md](./docs/decision-log.md) — Seed decisions `D1–D5` formatted for `.worklog/README.md`

---

## Gemini API Usage Rules (Runtime Feature)

- Use the official `@google/genai` SDK on the **backend only** (never call Gemini directly from the browser or expose `GEMINI_API_KEY` to Vite `VITE_*` env vars).
- Default model: `gemini-3.8-flash` (configurable via `GEMINI_MODEL` env var).
- Request structured JSON (`responseMimeType: "application/json"`) and validate with Zod before returning to clients.
- Always route failures (`!GEMINI_API_KEY`, `simulateAiFailure`, network error, timeout, 429, malformed JSON) through the deterministic Dart→Kotlin fallback mentor so the user experience never breaks.

---

## Workflow Rules for Gemini in Antigravity

- **Do not write application code before the user approves the plan and confirms the Proxify dashboard build stack.**
- When implementing each milestone:
  1. Work one milestone at a time.
  2. Update `.worklog/README.md` when making an architectural/tooling decision (`<200` lines total).
  3. Commit cleanly with `Decision: Dx` trailers — never squash or rebase.
  4. Run tests (`npm test`) and typecheck before claiming completion.
  5. Explain Kotlin idioms using Dart comparisons whenever helpful for the user's learning.
