import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Lock,
  Play,
  Sparkles,
  Wand2,
  Zap,
} from 'lucide-react';
import type {
  ArchitectGoalResult,
  GapAnalysisResult,
  RoadmapResult,
  RoadmapStep,
} from '@proxygap/shared';
import {
  AiThinkingPanel,
  ClassificationBadge,
  CodeSnippetCard,
  StepStatusBadge,
} from './StatusBadges.tsx';

interface Props {
  gapAnalysis: GapAnalysisResult;
  roadmap: RoadmapResult;
  busyStepId: string | null;
  architectResult: ArchitectGoalResult | null;
  architectLoading: boolean;
  onArchitectGoal: (projectBrief: string) => Promise<void>;
  onCompleteStep: (stepId: string) => void;
  onOpenMentor: (skillId: number, skillName: string) => void;
}

const PROJECT_PRESETS = [
  'Migrate my Flutter + Firebase app to a Kotlin Ktor backend with Coroutines, JWT auth & PostgreSQL',
  'Build an offline-first Kotlin Android app with Jetpack Compose, Coroutines & SQLite',
];

export function DashboardRoadmapView({
  gapAnalysis,
  roadmap,
  busyStepId,
  architectResult,
  architectLoading,
  onArchitectGoal,
  onCompleteStep,
  onOpenMentor,
}: Props) {
  const [expandedStepId, setExpandedStepId] = useState<string | null>(
    () => roadmap.upNext?.id ?? null,
  );
  const [projectBrief, setProjectBrief] = useState(PROJECT_PRESETS[0]);

  async function handleArchitectSubmit(e: FormEvent) {
    e.preventDefault();
    if (projectBrief.trim().length < 5) return;
    await onArchitectGoal(projectBrief.trim());
  }

  const waves = Array.from(new Set(roadmap.steps.map((s) => s.wave))).sort((a, b) => a - b);
  const gapItemBySkillId = new Map(gapAnalysis.items.map((item) => [item.skillId, item]));

  const remainingHours = Number(
    roadmap.steps
      .filter((s) => s.status !== 'completed')
      .reduce((sum, s) => sum + s.estimatedHours, 0)
      .toFixed(1),
  );
  const totalEffort = Math.max(0.5, remainingHours + gapAnalysis.totalHoursSaved);
  const savedRatio = Math.round((gapAnalysis.totalHoursSaved / totalEffort) * 100);

  // SVG progress ring geometry (r = 38, circumference = 238.76)
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (roadmap.readinessPercent / 100) * circumference;

  return (
    <div className="space-y-6">
      {/* Hero Transition Command Center */}
      <section
        aria-label="Transition command center"
        className="overflow-clip rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-6 text-white shadow-lg"
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
          {/* Left: Circular Gauge + Transfer Savings */}
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center lg:col-span-7">
            <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
              <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96" aria-hidden="true">
                <circle
                  cx="48"
                  cy="48"
                  r={radius}
                  fill="none"
                  stroke="rgb(30 41 59)"
                  strokeWidth="8"
                />
                <circle
                  cx="48"
                  cy="48"
                  r={radius}
                  fill="none"
                  stroke="rgb(99 102 241)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-extrabold tracking-tight">
                  {roadmap.readinessPercent}%
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Ready
                </span>
              </div>
            </div>

            <div className="min-w-0 flex-1 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-sky-500/20 px-2.5 py-0.5 font-semibold text-sky-300">
                  {roadmap.goalTitle}
                </span>
                <span className="text-slate-400">
                  {roadmap.completedCount}/{roadmap.totalActionableCount} steps done
                </span>
              </div>

              <h2 className="text-xl font-bold tracking-tight text-white">
                Your Dart experience already saves{' '}
                <span className="text-sky-300">{gapAnalysis.totalHoursSaved}h</span> of study
              </h2>

              <div className="space-y-1.5">
                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="bg-sky-400 transition-all"
                    style={{ width: `${savedRatio}%` }}
                    title={`Saved via Dart transfer: ${gapAnalysis.totalHoursSaved}h`}
                  />
                  <div
                    className="bg-indigo-500 transition-all"
                    style={{ width: `${100 - savedRatio}%` }}
                    title={`Remaining study: ${remainingHours}h`}
                  />
                </div>
                <div className="flex flex-wrap gap-4 text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-sky-400" />
                    {gapAnalysis.totalHoursSaved}h saved ({gapAnalysis.transferableCount} bridges)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-indigo-500" />
                    {remainingHours}h left ({gapAnalysis.netNewCount} net-new)
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {gapAnalysis.coveredCount} already covered
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Embedded Up Next Spotlight */}
          <div className="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-xs lg:col-span-5">
            {roadmap.upNext ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-indigo-500/20 px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-indigo-200">
                    <Play className="h-3 w-3" aria-hidden="true" />
                    Up Next · Wave {roadmap.upNext.wave}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-slate-300">
                    <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />~
                    {roadmap.upNext.estimatedHours}h left
                  </span>
                </div>

                <div>
                  <h3 className="text-lg font-bold text-white">{roadmap.upNext.skillName}</h3>
                  {roadmap.upNext.bridgeSummary && (
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      {roadmap.upNext.bridgeSummary}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    disabled={busyStepId === roadmap.upNext.id}
                    onClick={() => onCompleteStep(roadmap.upNext!.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-400 disabled:opacity-60"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    {busyStepId === roadmap.upNext.id ? 'Updating...' : 'Mark Complete'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenMentor(roadmap.upNext!.skillId, roadmap.upNext!.skillName)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20"
                  >
                    <Sparkles className="h-4 w-4 text-sky-300" aria-hidden="true" />
                    Open AI Mentor
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500/20 px-2 py-0.5 text-xs font-bold text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Goal Achieved
                </span>
                <p className="text-sm text-slate-200">
                  All roadmap steps are complete. Switch your goal in the top bar or customize
                  skills in Gap Analysis to keep adapting.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Live Adaptation Diff Strip */}
      {roadmap.lastAdaptationDiff && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/80 px-4 py-3 text-sm text-indigo-950"
        >
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white">
              <Zap className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <div>
              <span className="font-bold text-indigo-900">Path Adaptation: </span>
              <span>{roadmap.lastAdaptationDiff.summary}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 text-xs">
            {roadmap.lastAdaptationDiff.preservedCompleted.length > 0 && (
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-800">
                {roadmap.lastAdaptationDiff.preservedCompleted.length} preserved
              </span>
            )}
            {roadmap.lastAdaptationDiff.unlocked.length > 0 && (
              <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 font-semibold text-indigo-800">
                +{roadmap.lastAdaptationDiff.unlocked.length} unlocked
              </span>
            )}
          </div>
        </div>
      )}

      {/* AI Project Migration Architect */}
      <section
        aria-labelledby="ai-architect-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              id="ai-architect-heading"
              className="flex items-center gap-2 text-base font-bold text-slate-900"
            >
              <Wand2 className="h-4 w-4 text-indigo-600" aria-hidden="true" />
              AI Project Migration Architect (Goal from Real Project Brief)
            </h2>
            <p className="text-xs text-slate-600">
              Describe any project you want to build in Kotlin—AI selects required skills from{' '}
              <code>skills.json</code> and ProxyGap&apos;s deterministic engine recalculates your
              roadmap.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PROJECT_PRESETS.map((preset, idx) => (
              <button
                key={preset}
                type="button"
                onClick={() => setProjectBrief(preset)}
                className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
              >
                {idx === 0 ? 'Preset: Flutter → Ktor + JWT' : 'Preset: Compose + Coroutines'}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleArchitectSubmit} className="mt-3 flex flex-col gap-2 sm:flex-row">
          <label htmlFor="ai-project-brief" className="sr-only">
            Target Kotlin project brief
          </label>
          <input
            id="ai-project-brief"
            type="text"
            minLength={5}
            maxLength={500}
            value={projectBrief}
            onChange={(e) => setProjectBrief(e.target.value)}
            placeholder="e.g., Migrate my Flutter app to a Kotlin Ktor API with JWT auth..."
            className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900"
          />
          <button
            type="submit"
            disabled={architectLoading || projectBrief.trim().length < 5}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {architectLoading ? 'Architecting…' : 'Generate AI Roadmap'}
          </button>
        </form>

        {architectLoading && (
          <div className="mt-4">
            <AiThinkingPanel
              title="AI Project Architect"
              steps={[
                'Parsing your target Kotlin project requirements…',
                'Mapping 107 skills.json + Kotlin nodes with Zod validation…',
                'Running deterministic Dart transfer credit & topological sort…',
              ]}
            />
          </div>
        )}

        {!architectLoading && architectResult && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs">
            <div className="text-slate-700">
              <strong className="text-slate-900">{architectResult.goalTitle}:</strong>{' '}
              {architectResult.rationale} ({architectResult.selectedSkillCount} skills mapped)
            </div>
            <span
              className={`shrink-0 rounded-full px-2.5 py-0.5 font-semibold ${
                architectResult.degraded
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {architectResult.degraded ? 'Fallback Mapper' : 'Gemini Live'}
            </span>
          </div>
        )}
      </section>

      {/* Prerequisite-Ordered Wave Timeline */}
      <section aria-labelledby="roadmap-waves-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 id="roadmap-waves-heading" className="text-lg font-bold text-slate-900">
              Prerequisite-Ordered Learning Path
            </h2>
            <p className="text-sm text-slate-600">
              Waves enforce true dependencies (<code>Kotlin</code> foundations always precede{' '}
              <code>Android</code> and <code>Ktor</code>), ordering Dart quick-bridges first.
            </p>
          </div>
        </div>

        <div className="space-y-5">
          {waves.map((waveNum) => {
            const waveSteps = roadmap.steps.filter((s) => s.wave === waveNum);
            const completedInWave = waveSteps.filter((s) => s.status === 'completed').length;
            return (
              <div
                key={waveNum}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white">
                      W{waveNum}
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        Wave {waveNum}{' '}
                        {waveNum === 1
                          ? '· Foundations & Dart Quick Bridges'
                          : '· Dependent Skills & Frameworks'}
                      </h3>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-slate-500">
                    {completedInWave}/{waveSteps.length} complete
                  </span>
                </div>

                <ol className="relative space-y-3 border-l-2 border-slate-200 pl-5">
                  {waveSteps.map((step: RoadmapStep) => {
                    const gapItem = gapItemBySkillId.get(step.skillId);
                    const hasSnippets = Boolean(gapItem?.dartSnippet && gapItem?.kotlinSnippet);
                    const isExpanded = expandedStepId === step.id;

                    return (
                      <li
                        key={step.id}
                        className={`relative rounded-xl border p-4 transition-colors ${
                          step.status === 'completed'
                            ? 'border-emerald-200 bg-emerald-50/40'
                            : step.status === 'locked'
                              ? 'border-slate-200 bg-slate-50/70'
                              : 'border-indigo-200 bg-white shadow-xs'
                        }`}
                      >
                        {/* Timeline node dot */}
                        <span
                          aria-hidden="true"
                          className={`absolute top-5 -left-[29px] flex h-4 w-4 items-center justify-center rounded-full border-2 ${
                            step.status === 'completed'
                              ? 'border-emerald-600 bg-emerald-500'
                              : step.status === 'locked'
                                ? 'border-slate-400 bg-slate-200'
                                : 'border-indigo-600 bg-indigo-500'
                          }`}
                        />

                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-base font-bold text-slate-900">
                                {step.skillName}
                              </span>
                              <StepStatusBadge status={step.status} />
                              <ClassificationBadge classification={step.classification} />
                              {step.categoryName && (
                                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                                  Taxonomy: {step.categoryName}
                                </span>
                              )}
                            </div>

                            {step.bridgeSummary && (
                              <p className="text-xs leading-relaxed text-slate-600">
                                {step.bridgeSummary}
                              </p>
                            )}

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                              <span className="font-medium text-slate-700">
                                {step.status === 'completed'
                                  ? '0h left (Completed)'
                                  : `~${step.estimatedHours}h study`}
                              </span>
                              {step.transferCredit > 0 && (
                                <span className="inline-flex items-center gap-1 font-medium text-sky-700">
                                  <ArrowRight className="h-3 w-3" aria-hidden="true" />+
                                  {step.transferCredit.toFixed(2)} transfer credit from{' '}
                                  {step.matchedFromSkillName}
                                </span>
                              )}
                              {step.prerequisiteNames.length > 0 && (
                                <span className="inline-flex items-center gap-1">
                                  {step.status === 'locked' && (
                                    <Lock className="h-3 w-3 text-slate-400" aria-hidden="true" />
                                  )}
                                  Prereqs: {step.prerequisiteNames.join(', ')}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex shrink-0 flex-wrap items-center gap-2">
                            {hasSnippets && (
                              <button
                                type="button"
                                aria-expanded={isExpanded}
                                onClick={() => setExpandedStepId(isExpanded ? null : step.id)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                {isExpanded ? (
                                  <>
                                    Hide Diff <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                                  </>
                                ) : (
                                  <>
                                    Quick Diff{' '}
                                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                                  </>
                                )}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onOpenMentor(step.skillId, step.skillName)}
                              className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                            >
                              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                              Mentor
                            </button>
                            {step.status !== 'completed' && (
                              <button
                                type="button"
                                disabled={busyStepId === step.id || step.status === 'locked'}
                                onClick={() => onCompleteStep(step.id)}
                                className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
                              >
                                {busyStepId === step.id
                                  ? 'Saving...'
                                  : step.status === 'locked'
                                    ? 'Locked'
                                    : 'Mark Done'}
                              </button>
                            )}
                          </div>
                        </div>

                        {hasSnippets && isExpanded && (
                          <div className="mt-3 grid grid-cols-1 gap-3 border-t border-slate-200/70 pt-3 md:grid-cols-2">
                            <CodeSnippetCard
                              label={`Dart (${step.matchedFromSkillName ?? 'Existing'})`}
                              accent="dart"
                              code={gapItem!.dartSnippet!}
                            />
                            <CodeSnippetCard
                              label="Kotlin Equivalent"
                              accent="kotlin"
                              code={gapItem!.kotlinSnippet!}
                            />
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
