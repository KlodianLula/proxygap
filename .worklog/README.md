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
| LLM used in the agent feature | Gemini API (`gemini-2.5-flash`) with deterministic offline fallback |
| Extensions built, if any | Planned: Dart↔Kotlin Translator, Dependency Graph, Diagnostic Micro-Quiz |

## Decisions

### D1. Build in TypeScript (Node.js) for Close tier while teaching Dart-to-Kotlin

- **When:** day 1
- **Area:** architecture
- **Context:** Proxify dashboard offers `TypeScript (Node.js)` and `Kotlin` under `Close` for `Dart`. We needed to choose which stack to implement the service in to maximize idiomaticity, reliability, and demo breadth.
- **Options considered:** Build backend in `TypeScript (Node.js)` (Fastify + Drizzle + Vite/React); build backend in `Kotlin` (Ktor + Exposed).
- **Choice:** Build the full application in `TypeScript (Node.js)` while making Dart-to-Kotlin learning the core product domain.
- **Why:** Confirmed eligible on Proxify dashboard; shared TypeScript contracts across backend/frontend unlock cleaner idiomatic code, deeper tests, and tie-breaker extensions within the 5-day window.
- **Agent's role:** Agent verified `STACK_TIERS.md` and `README.md` eligibility rules, recommended `TypeScript (Node.js)`, and locked in the stack config.
- **Commits:** *(tagged `Decision: D1`)*
- **Looking back:** Strong choice for maximizing code idiomaticity and test coverage.
