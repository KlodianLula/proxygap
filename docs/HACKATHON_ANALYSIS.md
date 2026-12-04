# Hackathon Analysis — Go Beyond Your Stack (Proxify 2026)

Source of truth: [README.md](../README.md), [STACK_TIERS.md](../STACK_TIERS.md), [.worklog/README.md](../.worklog/README.md), and [skills.json](../skills.json).

---

## 1. Confirmed Hackathon Rules & Deadlines

| Requirement | Verified Rule (from Starter Repo) | Mandatory? |
|---|---|---|
| **Participation** | Solo only. | **Mandatory** |
| **Submission Deadline** | **Wed 9 Dec, 09:00 CET** via the challenge page in the Proxify Hackathons app. Results announced **Mon 14 Dec, 12:00 CET**. | **Mandatory** |
| **Repository Setup** | Clone starter repo, copy starter files into your own **new public repository**. First commit must come **after kick-off**. No earlier personal code (public templates, libraries, plugins, skills are allowed). | **Mandatory** |
| **Git History** | Keep git history intact: **never squash, rebase, or force-push**. | **Mandatory** |
| **Build Stack Rule** | Pick one stack from your assigned distance tier (`Close`, `Medium`, or `Far`) on your Proxify Hackathons dashboard and **build your solution in that stack**. *"Solutions built in a different stack are discarded."* | **Mandatory** |
| **Secrets & Privacy** | **Never keep a secret** — no API keys, tokens, or `.env` values in repo, logs, or stored data. No client code or client data in repo, video, or examples. | **Mandatory** |
| **Interface** | Any interface works: API, CLI, or UI. | Flexible |
| **Local Execution** | `README.md` must name the stack you built in and explain how to run the service locally. | **Mandatory** |

---

## 2. Stack Eligibility Verification & Crucial Conflict Analysis

### What the Official Rules Say
From [README.md](../README.md):
- *"Your distance (close, medium, or far) and available stacks are on your dashboard in the Proxify Hackathons app. Pick one stack for your solution and start building with it."*
- *"Then we score how idiomatic your code is in the stack you built in, and how well your agent feature works, including when an LLM call fails."*
- *"Build in one of the stacks that was assigned based on your distance tier. Solutions built in a different stack are discarded."*

From [STACK_TIERS.md](../STACK_TIERS.md):
| Home stack | Close | Medium | Far |
|---|---|---|---|
| **Dart** | `TypeScript (Node.js)`, `Kotlin` | `Go`, `Python`, `C# (.NET)` | `Rust`, `Elixir` |
| **TypeScript (Node.js)** | `Python`, `PHP` | `Go`, `Kotlin`, `Java` | `Rust`, `Elixir` |
| **JavaScript (Node.js)** | `Python`, `PHP` | `Go`, `Kotlin`, `Java` | `Rust`, `Elixir` |

### The Conflict / Clarification Required Before Coding
Your initial brief assumes:
> *"Kotlin is the target stack that ProxyGap will help learn as a Dart developer... The application itself should be implemented using Node.js + TypeScript on the backend, not Kotlin, unless the official hackathon requirements explicitly require otherwise."*

**Verified finding:** The hackathon **does** require the **application itself** to be built in one of the stacks assigned to you on your Proxify Hackathons dashboard — not merely taught as domain content.

Whether **Node.js + TypeScript** is compliant depends strictly on what your Proxify Hackathons dashboard displays:

1. **Scenario A — Compliant with `Node.js + TypeScript` (Preferred if eligible):**
   - Your Proxify dashboard lists **Home stack = `Dart`** and **Distance = `Close`**, AND **`TypeScript (Node.js)`** is shown as an available stack (and you select `TypeScript (Node.js)` in the hackathon app).
   - Because `STACK_TIERS.md` explicitly lists `TypeScript (Node.js)` alongside `Kotlin` in the `Dart -> Close` tier, building the ProxyGap backend in **TypeScript (Node.js)** is **100% eligible** under `STACK_TIERS.md`, while the app's **product domain** still teaches a **Dart -> Kotlin** transition!
   - *Watch-out:* Judges still grade *"how idiomatic your code is in the stack you built in"*, and you already have React/TS/JS experience — make sure your Node.js + TypeScript backend architecture is clean, strictly typed, idiomatic, and clearly named `TypeScript (Node.js)` in `README.md` and the submission form.

2. **Scenario B — Conflict (`Kotlin` is required for implementation):**
   - If your Proxify dashboard lists **Home stack = `TypeScript (Node.js)` or `JavaScript (Node.js)`** (where `TypeScript (Node.js)` is NOT an assigned unfamiliar stack, and `Kotlin` is in `Medium`), **OR** if your dashboard only assigned/selected **`Kotlin`** (under `Dart -> Close`), **building the backend in Node.js + TypeScript will result in automatic disqualification** (*"Solutions built in a different stack are discarded"*).
   - **Compliant approach in Scenario B:** Build the ProxyGap backend/core engine in **idiomatic Kotlin (Ktor + Gradle Kotlin DSL + kotlinx.serialization + Exposed/SQLite + JUnit 5)** and either keep a thin React + Vite UI (talking to the Kotlin API) or serve HTML/UI from Kotlin.

3. **Scenario C — Neither TS nor Kotlin is on your dashboard (e.g., `Dart -> Medium: Go, Python, C#` or `Far: Rust, Elixir`):**
   - The backend must be implemented in one of the stacks listed on your Proxify Hackathons dashboard.

> **Action Gate before Milestone 1:** Check your Proxify Hackathons app dashboard right now to confirm your exact Home Stack, assigned Distance Tier, and selected build stack (`TypeScript (Node.js)` vs `Kotlin`). Both architectural options are fully planned in [TECHNICAL_ARCHITECTURE.md](./TECHNICAL_ARCHITECTURE.md).

---

## 3. Five Mandatory Core Capabilities & Judging Criteria

Every entry is judged identically on two axes after verifying all five core capabilities work on screen:

1. **Five Core Capabilities (Pass/Fail Gate in Demo Video):**
   | # | Capability | Official Requirement | ProxyGap Mapping |
   |---|---|---|---|
   | 1 | **Skill profile** | Store skills, levels, experience, and goal (role, project, or new stack) of users. | Persistent profile editor + preset Dart/Flutter developer profile with `0-4` proficiency levels, years of experience, and selectable transition goals. |
   | 2 | **Gap analysis** | List skills missing for the goal, starting from `skills.json`. Additional skills can be added or removed. | Deterministic engine grounded in the 100 skills from `skills.json` + granular Kotlin concept overlay + UI/API controls to add or remove skills from the profile or goal. |
   | 3 | **Learning path** | Show the path to achieve the missing skills. | Topologically ordered roadmap distinguishing `skills.json` categories from real prerequisites, prioritizing transferable Dart->Kotlin bridges first. |
   | 4 | **Progress check** | Tell when a step is done, what comes next, and what happens if the path changes. | Step completion & verification checks, explicit "Up Next" recommender, and live **Path Adaptation Diff** when skills/goals change. |
   | 5 | **Agent feature** | Show how the use of LLM/agent changes the experience — **including when an LLM call fails**. | Contextual Dart-to-Kotlin AI Mentor (concept bridge, exercise generator, code review) + live **resilient fallback mode** when Gemini API fails/times out/is rate-limited. |

2. **Scoring Dimensions:**
   - **Code idiomaticity** in the stack you built in (clean types, idiomatic async/error handling, validation, tests, project structure).
   - **Agent feature quality & failure handling** (genuinely improves learning beyond static text, and gracefully degrades when an LLM call fails).

3. **Tie-Breaker — Extensions:**
   - *"Extensions don't add points, but if two shortlisted entries are tied, the one with more extensions wins."*
   - Any extension built must also be demonstrated in the <=3 minute video.

---

## 4. Inspection of `skills.json` Taxonomy

Programmatic inspection of [skills.json](../skills.json) revealed:
- **Total skills:** `100`
- **Root skills (`parent_id: null`):** `40`
- **Missing parents / broken links:** `0`
- **Maximum hierarchy depth:** `3` (e.g., `JavaScript(7) -> TypeScript(26) -> Angular(181)`, `JavaScript(7) -> Node.js(33) -> Nest.js(163)`, `QA(386) -> Automation Testing(414) -> Playwright(521)`)

### Key Structural Observations for ProxyGap
1. **Categorization != Learning Prerequisites:**
   - `Android (110)` is the parent of `Kotlin (124)` — yet in reality, developers learn Kotlin syntax/types *before* Android SDK, and Kotlin is also used for backend/multiplatform without Android.
   - `Mobile (388)` is the parent of `Firebase (139)`, while `Flutter (42)` is under `Dart (186)` instead of `Mobile (388)`.
   - `Next.js (113)` is under `Node.js (33)` rather than `React.js (9)`.
2. **Sparse Kotlin/Dart Granularity:**
   - `Dart (186)` has only 1 child: `Flutter (42)`.
   - `Kotlin (124)` is a leaf node with 0 children.
   - Therefore, ProxyGap **must** start from `skills.json` (loading all 100 official nodes unchanged) and layer **additional granular skills** (which can also be added/removed by the user, directly fulfilling Capability 2) plus a separate **prerequisite & transferability graph** rather than treating `parent_id` as a prerequisite edge.

---

## 5. Submission Checklist & Conventions

| Artifact | Official Requirement | Our Plan |
|---|---|---|
| **Public Repo** | New public Git repo containing starter files + our code; first commit after kick-off; no squashing/rebasing/force-pushing. | Create new repo from starter files once approved; preserve `README.md`, `STACK_TIERS.md`, `skills.json`. |
| **Decision Log** | Must use [.worklog/README.md](../.worklog/README.md) template, stay **under 200 lines**, delete example block, log decisions `D1..Dn` **in real time** (same commit or earlier), and tag commits with `Decision: Dx` trailer on the last line. | Keep `docs/decision-log.md` aligned with `.worklog/README.md` during planning; mirror into `.worklog/README.md` incrementally across commits from Day 1 to Day 5. |
| **Agent Files** | Include agent config (`AGENTS.md`, `GEMINI.md`, etc.) + tool session logs (scrubbed of local paths, emails, account IDs). | Commit `AGENTS.md` and `GEMINI.md` cleanly; scrub session logs before final submission. |
| **Demo Video** | <= 3 minutes, screen recording only, showing all 5 core capabilities (including LLM failure fallback) + extensions. | Scripted tight 2m45s flow in [DEMO_STRATEGY.md](./DEMO_STRATEGY.md). |
| **README** | Names build stack and explains local run instructions. | Clear step-by-step setup, env var docs (`.env.example` only), test commands. |
