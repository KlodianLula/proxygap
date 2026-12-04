# Product Strategy — ProxyGap

## 1. Product Vision & Positioning

**One-liner:** *ProxyGap turns what you already know in Dart into a fast-track bridge to Kotlin — mapping transferable mental models, isolating true knowledge gaps, and pairing a deterministic adaptive roadmap with a resilient AI mentor.*

Most "AI learning assistants" fail developers for three reasons:
1. **Zero-context generic syllabi:** They tell a seasoned Dart/Flutter developer to "start with variables and loops," wasting time on concepts they already mastered.
2. **Black-box hallucinated paths:** Pure LLM roadmaps invent inconsistent prerequisites, reorder topics randomly on refresh, and break when an API call fails.
3. **Passive chat UI:** A generic chatbot explains syntax in isolation instead of connecting it to the developer's existing mental model and tracking measurable mastery.

**ProxyGap's Core Differentiator:** **Transfer-First Gap Intelligence + Deterministic Adaptation + Contrastive AI Mentoring.**
- **Explainable Core:** Skill gap scoring, transfer credits, prerequisite ordering, and roadmap adaptation are **100% deterministic** and inspectable.
- **AI Where It Shines:** Gemini powers **contrastive Dart ↔ Kotlin explanations**, personalized micro-exercises grounded in the user's current roadmap step, and code feedback — backed by a deterministic fallback engine when the LLM is unavailable.

---

## 2. Target User & Primary Hackathon Persona

- **Primary Persona:** Mid-level **Dart & Flutter Developer** (also familiar with Firebase, REST APIs, Git, TypeScript/React) transitioning to **Kotlin**.
- **Starting Profile (Pre-loaded Seed + Editable):**
  - `Dart (186)` — Level 4 (Expert), 3.5 yrs
  - `Flutter (42)` — Level 3 (Advanced), 3 yrs
  - `Firebase (139)` — Level 3 (Advanced), 2.5 yrs
  - `REST API (377)` — Level 3 (Advanced), 3 yrs
  - `Git (233)` — Level 3 (Advanced), 4 yrs
  - `TypeScript (26)` — Level 2 (Intermediate), 1.5 yrs
- **Primary Goal:** **"Kotlin Developer (Backend & Cross-Platform Readiness)"** or **"Kotlin Android Developer"** (switchable live!).

---

## 3. How Existing Skills Drive the Experience

Instead of binary "known / unknown," ProxyGap classifies every required target skill into **four explainable states**:

| Classification | Meaning | Dart -> Kotlin Example | Roadmap Behavior |
|---|---|---|---|
| **Covered** | Current proficiency >= Target level | `Git (233)` (Lv 3 >= Lv 2), `REST API (377)` (Lv 3 >= Lv 3) | Marked complete automatically; 0 study hours needed. |
| **Direct Transfer (Quick Bridge)** | Core mental model transfers directly; only syntax/idiom delta needed | `Kotlin Null Safety & Type System` (Dart sound null safety `String?`, `??`, `?.` -> Kotlin `String?`, `?:`, `?.`, `let`) | Fast-track "Bridge Module" (high transfer credit `0.60`, prioritized early for momentum). |
| **Adaptable (Mental Model Shift)** | Familiar concept exists in Dart, but Kotlin semantics/runtime differ significantly | `Coroutines & Structured Concurrency` (Dart single-threaded `Future`/`async-await`/`Stream` -> Kotlin multi-threaded `Dispatchers`, `suspend`, `CoroutineScope`, `Flow`) | Medium module focusing specifically on *differences & pitfalls* (transfer credit `0.35`). |
| **Net-New Gap** | No direct equivalent in the user's existing profile | `JVM Build & Gradle Kotlin DSL`, `Kotlin Data/Sealed Classes + Smart Casts` (or `Jetpack Compose` / `Ktor Routing & Plugins`) | Full foundational module with prerequisites enforced (transfer credit `0.00`). |

> **Key Safeguard:** Knowing `Dart` **never** marks `Kotlin` as already mastered. Transfer credit reduces *estimated effort* and tailors explanations, while every Kotlin gap still requires completion/verification in the roadmap.

---

## 4. Deterministic Skill Gap & Learning Path Engine

### Why Deterministic First?
Judges can verify exactly *why* Skill A precedes Skill B, why a skill is flagged as a gap, and what happens when a goal changes — with zero LLM latency, zero API cost, and 100% testability.

### Step-by-Step Algorithm

1. **Two-Layer Skill Graph (`skills.json` + Overlay):**
   - **Base Taxonomy:** All 100 nodes loaded verbatim from [skills.json](../skills.json). `parent_id` is displayed as **Domain Category** (e.g., `Android -> Kotlin`, `Dart -> Flutter`), never blindly treated as a learning prerequisite.
   - **Granular Concept & Custom Skills:** Because `Kotlin (124)` is a single leaf in `skills.json`, ProxyGap attaches granular sub-skills (e.g., `Kotlin Null Safety & Types`, `Data Classes & Sealed Hierarchies`, `Extension Functions & Lambdas`, `Coroutines & Flow`, `Gradle & JVM Basics`, `Ktor / Kotlin HTTP APIs`) AND allows users to **add or remove** any `skills.json` skill or custom skill in both their profile and target goal.

2. **Gap Calculation Formula:**
   For each required skill $s$ in target goal $G$ (with `requiredLevel` $\in \{1..4\}$):
   - $\text{rawGap}(s) = \max(0, \text{requiredLevel}(s) - \text{userLevel}(s))$
   - $\text{bestTransfer}(s) = \max_{u \in \text{UserSkills}} \left( \text{bridgeCredit}(u \to s) \times \frac{\text{userLevel}(u)}{4} \right)$, capped at $\min(0.65 \times \text{requiredLevel}(s), \text{requiredLevel}(s) - 0.5)$ whenever $\text{rawGap}(s) > 0$.
   - $\text{effectiveGap}(s) = \max(0, \text{rawGap}(s) - \text{bestTransfer}(s))$
   - $\text{estimatedHours}(s) = \text{round}(\text{baseHours}(s) \times \frac{\text{effectiveGap}(s)}{\text{requiredLevel}(s)}, 0.5)$

3. **Prerequisite Ordering (Topological Sort + Priority Tie-Breaker):**
   - Separate `prerequisite_edges` table defines true learning order (e.g., `Kotlin Null Safety` -> `Data/Sealed Classes` -> `Coroutines & Flow` -> `Ktor / Android`).
   - Kahn's topological sort builds valid dependency waves, ensuring `Kotlin` concepts always precede `Android (110)` or `Spring Boot (80)` (fixing the `skills.json` `Android -> Kotlin` inversion!).
   - Within the same dependency wave, steps are ranked by:
     1. **Foundation / Unblocker count** (skills unlocking more downstream skills come first).
     2. **Quick-win transferability** (high Dart transfer credit early to build immediate confidence).
     3. **Gap severity $\times$ goal weight**.

4. **Progress Check & Dynamic Path Adaptation:**
   - **Completing a step:** Updates step status to `completed`, increments user's skill proficiency (or records verification), unlocks newly satisfied downstream steps (`locked` -> `ready`), and computes the new **"Up Next"** recommendation + readiness %.
   - **Changing goal or editing skills:** Re-runs the engine against the updated skill set and produces a structured **`AdaptationDiff`**:
     - `preservedCompleted`: previously completed skills kept intact.
     - `addedSteps`: newly required gaps.
     - `removedSteps`: skills no longer needed.
     - `reorderedSteps`: steps whose wave/priority shifted.
     - Human-readable summary banner (e.g., *"Goal updated to Kotlin Backend: preserved 2 completed Kotlin foundations, added Ktor & Gradle, removed Jetpack Compose"*).

---

## 5. AI Mentor Strategy (Beyond a Generic Chatbot)

The AI Mentor is **context-injected** with the user's full skill profile, active goal, current roadmap step, and specific Dart-to-Kotlin transfer bridges.

### Four Purpose-Built Mentor Modes
1. **Explain via Dart Bridge:** Structured output containing:
   - *Mental Model Anchor* ("In Dart you know `Future` + `async/await`...")
   - *Side-by-Side Code Comparison* (Dart snippet vs idiomatic Kotlin snippet)
   - *Gotchas & Traps for Dart Devs* (e.g., Kotlin `val` vs Dart `final`/`const`, JVM type erasure, `Flow` cold streams vs Dart broadcast `Stream`).
2. **Adaptive Practice Exercise:** Generates a targeted coding or conceptual challenge calibrated to the user's current step and proficiency level, with hints.
3. **Code / Answer Review:** Evaluates the user's Kotlin attempt, explains mistakes by referencing Dart habits (e.g., *"You wrote `new` or forgot `suspend`"*), and can recommend marking the step complete when passed!
4. **Next-Step Coach:** Recommends what to study next and why based on remaining gaps and momentum.

### Cost Control & Mandatory Failure Resilience
- **SQLite Cache:** Mentor briefings for identical `(skill, sourceStack, targetLevel, mode)` are cached to avoid redundant Gemini calls.
- **Strict JSON Schema + Zod Validation:** Every Gemini response is parsed and validated; invalid JSON triggers graceful fallback instead of crashing.
- **Deterministic Offline Fallback Engine:** Curated Dart-to-Kotlin bridge knowledge packs + rule-based exercise verifier automatically take over if `GEMINI_API_KEY` is absent, rate-limited (`429`), times out, or when **"Simulate AI Outage"** mode is toggled during the demo.

---

## 6. Essential Screens vs Scope Discipline

### Core MVP Screens (5 Focused Views in One Cohesive App Shell)
1. **Transition Dashboard:** Readiness gauge (`%`), hours saved via Dart transfer credit, "Up Next" card, goal switcher, and live Adaptation Diff toast/banner.
2. **Skill Profile & Graph Explorer:** Pre-populated Dart/Flutter profile + searchable 100-skill picker from `skills.json` + custom skill creator + proficiency sliders (`0-4`).
3. **Gap Analysis & Stack Comparison Matrix:** Side-by-side `Dart -> Kotlin` breakdown grouped by `Covered`, `Quick Bridge`, `Adaptable`, and `Net-New Gap`, with inline **Add/Remove Goal Skill** controls.
4. **Adaptive Learning Roadmap:** Ordered dependency waves (`Locked` / `Ready` / `In Progress` / `Completed`), transfer credit badges, "Mark Done & Verify" actions, and live diff view on goal/skill changes.
5. **AI Mentor Workspace (Slide-over or Dedicated Split Pane):** Context-locked to the selected roadmap step, with *Dart↔Kotlin Bridge*, *Practice Exercise*, *Review My Code*, and a visible *AI Status Badge* (`Gemini Live` vs `Resilient Fallback Active`) + demo toggle to prove failure handling.

### Planned Extensions (Tie-Breakers After MVP Is Complete)
1. **Extension A — Live Dart-to-Kotlin Snippet Translator:** Paste Dart code and see idiomatic Kotlin + semantic annotations side-by-side.
2. **Extension B — Visual Dependency & Transfer Graph:** Interactive SVG/canvas graph comparing `skills.json` taxonomy categories vs real prerequisite & transfer edges.
3. **Extension C — 3-Question Diagnostic Micro-Quiz:** Rapidly calibrates a developer's starting Kotlin proficiency before generating their roadmap.

### Explicitly Out of Scope (Avoid Overengineering)
- Multi-user OAuth / Firebase Auth login flows (solo demo uses local profile switcher instead).
- Real Kotlin compiler sandbox / Docker container execution (use structured AI + rule-based code review instead of heavy JVM execution sandboxes).
- Full LMS video hosting, billing, social feeds, or mobile native apps.
