# AGENTS.md — ProxyGap Agent Engineering Rules

This repository contains **ProxyGap**, a hackathon entry for **Go Beyond Your Stack (Proxify 2026)**.
All coding agents working in this repository must follow these rules without exception.

---

## 1. Non-Negotiable Hackathon Guardrails

1. **Preserve Starter Files:** Never delete, corrupt, or overwrite `STACK_TIERS.md` or `skills.json`. Keep `skills.json` as read-only source taxonomy; layer extra skills and prerequisite/transfer edges in application seed data or DB tables.
2. **Build Stack Compliance:** Verify the confirmed submission stack (`TypeScript (Node.js)` or `Kotlin`) before writing application code. Every backend module must follow idiomatic conventions of that chosen stack.
3. **Never Keep a Secret:**
   - Never commit `.env`, API keys, tokens, personal emails, local absolute user paths, or client data.
   - Only commit `.env.example` with empty placeholder keys.
   - Never print or persist `GEMINI_API_KEY` in logs, SQLite tables, or HTTP error payloads.
4. **Git History Integrity:**
   - Never squash, rebase, force-push, or rewrite git history.
   - Tag every commit implementing a logged architectural/product decision with a trailer on the last line:
     ```text
     Decision: D1
     ```
5. **Worklog Discipline (`.worklog/README.md`):**
   - Log real architectural/tooling/data decisions incrementally in `.worklog/README.md` in the same commit as (or before) the code carrying them out.
   - Keep `.worklog/README.md` strictly **under 200 lines** and remove the template example block before final submission.

---

## 2. Architecture & Domain Invariants

- **Deterministic Core First:** Gap calculations, transfer credits, topological roadmap sorting, and `AdaptationDiff` recalculations MUST remain pure, deterministic, and unit-tested. Never delegate core gap scoring or ordering solely to an LLM.
- **Category != Prerequisite:** Do not assume `skills.json` `parent_id` implies a learning prerequisite (e.g., `Android (110)` is parent of `Kotlin (124)` in `skills.json`, but `Kotlin` must be learned before `Android`).
- **Transfer Safety:** A high `Dart` proficiency grants transfer credit and tailored explanations for `Kotlin`, **never** automatic mastery of a target-language gap (`effectiveGap > 0` whenever `rawGap > 0`).
- **Mandatory LLM Failure Resilience:** Every Gemini API call must enforce timeouts, strict Zod schema validation, sanitized error logging, SQLite response caching, and automatic failover to the deterministic Dart→Kotlin fallback mentor (HTTP 200 with `degraded: true`), never crashing the UI.

---

## 3. Coding, Validation & Testing Standards

- **Validation:** Validate all API request/response payloads and environment variables with Zod (or `kotlinx.serialization` + explicit validators under the Kotlin contingency).
- **Testing Gate:** Every milestone must ship with passing automated tests:
  - Domain engines (`gap-engine`, `path-engine`) unit-tested in isolation.
  - API routes integration-tested via `fastify.inject()` + SQLite `:memory:` (including mocked Gemini 429/timeout/malformed-JSON failure paths).
  - Critical React UI flows tested with Vitest + React Testing Library.
- **Dart-to-Kotlin Learning Support:** When generating Kotlin domain examples or explanations (or Kotlin backend code if triggered), include concise inline notes explaining Kotlin idioms relative to Dart (`val` vs `final`, `data class` vs `freezed`, `suspend`/`Flow` vs `Future`/`Stream`).
