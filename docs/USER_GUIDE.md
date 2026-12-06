# ProxyGap User Guide & Feature Reference

Welcome to **ProxyGap** — an adaptive developer learning platform that maps what you already know in **Dart / Flutter** to a structured, prerequisite-ordered **Kotlin** roadmap, backed by a Gemini AI mentor with guaranteed offline fallback.

---

## 1. Quick Start

### Option A — Free Offline / Fallback Mode (Zero API Keys Required)
```bash
npm install
npm run dev
```
Open **`http://localhost:5173`**. All 5 core capabilities and all 3 extensions work out of the box using the deterministic Dart→Kotlin bridge knowledge pack.

### Option B — Live Gemini AI Mode (Free Tier, No Credit Card)
1. Visit **[Google AI Studio](https://aistudio.google.com/)** and sign in with a Google account.
2. Click **Get API key → Create API key** (keep it unlinked from Cloud Billing for the free tier).
3. Configure `.env` locally (never commit `.env`):
   ```bash
   cp .env.example .env
   ```
   ```env
   GEMINI_API_KEY=your_key_here
   GEMINI_MODEL=gemini-3.8-flash
   ```
4. Start the app with `npm run dev` — the header badge switches to **`Gemini Live (gemini-3.8-flash)`**.

---

## 2. Walkthrough of Every Screen & Feature

### Header Command Bar
- **Goal Switcher (`Goal:`):** Switch live between *Kotlin Developer (Core & Backend)* and *Kotlin Android Developer*. Your completed Kotlin foundations are automatically preserved and an **`AdaptationDiff`** banner summarizes what was added, removed, or unlocked.
- **AI Status / Outage Toggle:** Shows whether Gemini is live or running on fallback. Click it at any time to toggle **`Simulated AI Outage`** and verify graceful degradation.
- **AI Mentor:** Opens the contrastive Dart→Kotlin mentor drawer for your **Up Next** skill.
- **Reset:** Restores the demo profile, custom goal skills, and roadmap progress to the initial Dart/Flutter starting state.

### Tab 1 — Dashboard & Roadmap
- **Transition Command Center:** Displays your **Kotlin Readiness %** gauge, **hours saved via Dart transfer credit**, remaining study hours, and the **Up Next** recommended step.
- **AI Project Migration Architect:** Describe any target Kotlin project (or click a 1-click preset like **Preset: Flutter → Ktor + JWT**) and click **Generate AI Roadmap**. While Gemini thinks, an animated pipeline indicator runs, then maps your brief onto `skills.json` + Kotlin nodes and updates your roadmap deterministically (with offline keyword fallback if Gemini is unavailable).
- **Prerequisite-Ordered Waves:** Learning steps are grouped into topological dependency waves (e.g., *Kotlin Null Safety* → *Data/Sealed Classes & Extensions* → *Coroutines & Flow* → *Ktor / Android*).
- **Quick Diff:** Expand **Quick Diff** on any transferable step to compare Dart and Kotlin syntax side-by-side and copy snippets in one click.
- **Mark Done / Mark Complete:** Marks a step finished, increments your skill proficiency, unlocks dependent Wave 2/3 steps, and updates **Up Next**.

### Tab 2 — Gap Analysis
- **Filter Pills:** Slice target requirements by `All`, `Quick Bridge`, `Adaptable`, `Net-New`, or `Covered`.
- **Coverage & Transfer Visual:** Each row shows a stacked progress bar combining current proficiency (emerald), Dart transfer credit (sky blue), and remaining effective gap (amber).
- **Customize Goal Skills:** Pick any skill from the 100-node `skills.json` taxonomy or granular overlay and click **Add Skill to Goal**, or click **Remove** on any row to adapt the roadmap immediately.

### Tab 3 — Skill Profile
- **Tactile Proficiency Controls:** Update any existing skill (`1·Beg`, `2·Int`, `3·Adv`, `4·Exp`) or remove it; gaps and study hours recalculate immediately.
- **Search 100+ `skills.json` Nodes:** Filter by keyword or domain chip (`language`, `mobile`, `engineering`, `devops`, `ai`) to add skills to your profile.
- **Create Additional Custom Skill:** Add custom skills (e.g., *Kotlin Multiplatform*) linked to a category group.

### Tab 4 — Extensions Lab
- **Extension A — Live Dart ↔ Kotlin Idiom Translator:** Pick a preset snippet (`Null Safety`, `Async Future`, `Expression Arrow`) or paste Dart code to translate it into idiomatic Kotlin with construct-level annotations (works both live via Gemini and via deterministic fallback).
- **Extension B — Interactive Dependency & Transfer Graph:** Toggle between **True Prerequisites & Transfers** (showing Dart/Flutter transfer edges feeding topological Kotlin waves) and **Raw `skills.json` Taxonomy** (showing why `Android → Kotlin` categorization must be separated from learning prerequisites). Click any graph node to inspect it or jump straight into the AI Mentor.
- **Extension C — 3-Question Calibration Micro-Quiz:** Answer three Dart-to-Kotlin questions to calibrate your starting Kotlin proficiency and automatically recalculate your roadmap.

### AI Mentor Drawer
- **Dart Bridge Explain:** Mental model anchor connecting Dart concepts to Kotlin, side-by-side code snippets, and Dart developer gotchas.
- **Practice Exercise:** Calibrated coding challenge with starter template and optional hint.
- **Review My Code:** Evaluates your Kotlin code (both via Gemini and offline heuristic checks that catch Dart carry-overs like `final`, `??`, semicolons, or untouched `// TODO`s) and lets you mark the step complete when passed.
- **Next-Step Coach:** Explains what to study next and why based on your active roadmap.

---

## 3. REST API Quick Reference

All endpoints live under `/api/v1` and validate payloads with Zod:
- `GET /api/v1/health` — Service + AI readiness status (never exposes keys)
- `GET /api/v1/skills` / `POST /api/v1/skills` — Taxonomy catalog + custom skill creation
- `GET /api/v1/profiles/:id` / `PUT /api/v1/profiles/:id/skills` / `POST /api/v1/profiles/:id/reset`
- `GET /api/v1/goals` / `POST /api/v1/profiles/:id/goal` — Switch goals or add/remove target skills
- `GET /api/v1/profiles/:id/gap-analysis` & `GET /api/v1/profiles/:id/roadmap`
- `POST /api/v1/profiles/:id/roadmap/steps/:stepId/complete`
- `POST /api/v1/mentor/explain` | `/exercise` | `/review` | `/coach`
- `POST /api/v1/extensions/translate` | `GET /api/v1/extensions/quiz/:profileId` | `POST /api/v1/extensions/quiz/submit`
