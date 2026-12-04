# Demo & Winning Strategy — ProxyGap

**Official Video Constraints (from [README.md](../README.md)):**
- **Length:** Up to **3 minutes** (target **2:40–2:50** for comfortable margin).
- **Format:** Screen recording only. Hosted on YouTube, Vimeo, or Loom.
- **Must Prove On Screen:** All **5 core capabilities** working end-to-end, including **what happens when an LLM call fails**, plus any **Extensions** built for tie-breaking.

---

## 1. First 30 Seconds: What Judges Must Understand Immediately

Within the first 30 seconds, the judge should grasp:
1. **The Problem:** Generic AI roadmaps treat a senior Dart/Flutter developer learning Kotlin like a total beginner—and break when an LLM call fails.
2. **The Solution:** **ProxyGap** anchors on what you already know (`skills.json` profile), separates `skills.json` taxonomy categories from true prerequisites, computes **deterministic Dart→Kotlin transfer gaps**, and layers a **failure-resilient Gemini Mentor** on top.
3. **Visual Proof:** Instant dashboard metrics (`42% Ready`, `~11.5 hrs saved via Dart transfer credit`, `Up Next: Kotlin Null Safety Bridge`).

---

## 2. Tight 2m45s Screen-Recording Script

| Time | Capability Shown | Exact Screen Actions & Narration Points |
|---|---|---|
| **0:00 – 0:25** | **Intro + Cap 1: Skill Profile** | Open **Dashboard** & **Skill Profile**. Show pre-loaded Dart/Flutter developer (`Dart Lv 4`, `Flutter Lv 3`, `Firebase Lv 3`, `REST API Lv 3`). Bump `Dart` or add `TypeScript (26)` from the `skills.json` searchable picker, save, and show persisted state. |
| **0:25 – 0:55** | **Cap 2: Gap Analysis (from `skills.json` + Add/Remove)** | Open **Gap Analysis**. Show all 100 `skills.json` nodes respected + granular Kotlin modules. Highlight the four buckets: `Covered` (`Git`, `REST API`), `Quick Bridge` (`Null Safety` with 60% Dart credit), `Adaptable` (`Coroutines vs Dart Future/Stream`), `Net-New` (`Gradle & JVM`). **Demonstrate adding a skill** (e.g., `Spring Boot (80)` or `Ktor`) and **removing a skill**, watching gaps recalculate live. |
| **0:55 – 1:25** | **Cap 3: Learning Path** | Open **Adaptive Roadmap**. Point out topological waves: `Kotlin Foundations` comes **before** `Android` (explicitly noting we fixed `skills.json`'s `Android -> Kotlin` categorization!) and quick-win Dart bridges appear in Wave 1. |
| **1:25 – 2:00** | **Cap 4: Progress Check & Path Adaptation** | Click **"Mark Complete"** on `Kotlin Null Safety & Types` -> show step turn green, `Readiness %` rise, Wave 2 (`Data & Sealed Classes`) unlock, and **"Up Next"** update. Then **switch Target Goal** from `Kotlin Developer` to `Kotlin Android Developer` -> show the **Adaptation Diff Banner** (*"Preserved 1 completed foundation, added Jetpack Compose & Android, removed Ktor"*). |
| **2:00 – 2:30** | **Cap 5: AI Mentor + LLM Failure Handling** | Open **AI Mentor Drawer** on `Coroutines & Flow`. Run **"Explain via Dart Bridge"** (Gemini Live badge -> contrastive `Future`/`Stream` vs `suspend`/`Flow` + generated micro-exercise + quick code review). **Then toggle `Simulate AI Outage` (or show live failure fallback):** trigger another Mentor request -> show amber **`Resilient Fallback Active`** badge and seamless deterministic Dart→Kotlin bridge guidance + exercise with zero crash! |
| **2:30 – 2:45** | **Extensions (Tie-Breaker) + Wrap-up** | Briefly flash **Extension A (Dart ↔ Kotlin Live Translator)** and/or **Extension B (Dependency & Transfer Graph)** + show passing `npm test` terminal output. |

---

## 3. What to Highlight vs. What to Leave Out

### Must Highlight (Scoring Multipliers)
- **Transfer credit transparency:** Show the exact formula/reason (`Dart Lv 4 -> 60% bridge credit -> 1.5h instead of 4.0h`).
- **Category vs. Prerequisite distinction:** Explicitly call out `Android (110) -> Kotlin (124)` in `skills.json` and show why your engine orders `Kotlin` before `Android`.
- **Live LLM Failure Resilience:** Make the fallback demo unmistakable (clear badge, fallback reason, uninterrupted UX).
- **Idiomatic Code Quality:** Briefly show project structure / passing Vitest suite if 5 seconds remain.

### Leave Out of the Demo Video
- Do not spend time on login/signup forms, CSS tweaking, or raw `skills.json` scrolling.
- Do not read long paragraphs of AI output word-for-word—point to the structured sections (*Mental Anchor*, *Dart vs Kotlin*, *Dart Trap*).
- Do not show `.env` files, API keys, local user paths, or personal emails on screen!
