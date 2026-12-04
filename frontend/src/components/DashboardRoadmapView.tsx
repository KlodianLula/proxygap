import { CheckCircle2, Clock, Lock, Sparkles, TrendingUp, Zap } from 'lucide-react';
import type { GapAnalysisResult, RoadmapResult, RoadmapStep } from '@proxygap/shared';
import { ClassificationBadge, StepStatusBadge } from './StatusBadges.tsx';

interface Props {
  gapAnalysis: GapAnalysisResult;
  roadmap: RoadmapResult;
  busyStepId: string | null;
  onCompleteStep: (stepId: string) => void;
  onOpenMentor: (skillId: number, skillName: string) => void;
}

export function DashboardRoadmapView({
  gapAnalysis,
  roadmap,
  busyStepId,
  onCompleteStep,
  onOpenMentor,
}: Props) {
  const waves = Array.from(new Set(roadmap.steps.map((s) => s.wave))).sort((a, b) => a - b);

  return (
    <div className="space-y-6">
      {/* KPI Summary Cards */}
      <section aria-label="Transition metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-slate-500">
            <span>Kotlin Readiness</span>
            <TrendingUp className="h-4 w-4 text-indigo-600" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">{roadmap.readinessPercent}%</p>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all"
              style={{ width: `${roadmap.readinessPercent}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-slate-500">
            <span>Hours Saved via Dart</span>
            <Zap className="h-4 w-4 text-sky-600" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-bold text-sky-700">{gapAnalysis.totalHoursSaved}h</p>
          <p className="mt-1 text-xs text-slate-600">
            {gapAnalysis.transferableCount} transferable bridge skill(s)
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-slate-500">
            <span>Remaining Study</span>
            <Clock className="h-4 w-4 text-amber-600" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {roadmap.steps
              .filter((s) => s.status !== 'completed')
              .reduce((sum, s) => sum + s.estimatedHours, 0)
              .toFixed(1)}
            h
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {roadmap.completedCount} of {roadmap.totalActionableCount} steps completed
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-slate-500">
            <span>Skill Breakdown</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          </div>
          <p className="mt-2 text-lg font-semibold text-slate-900">
            {gapAnalysis.coveredCount} Covered · {gapAnalysis.transferableCount} Bridge ·{' '}
            {gapAnalysis.netNewCount} New
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Grounded in 100 skills.json nodes + overlay
          </p>
        </div>
      </section>

      {/* Live Adaptation Diff Banner */}
      {roadmap.lastAdaptationDiff && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 text-sm text-indigo-950"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-indigo-900">Live Path Adaptation</span>
            <span className="text-xs text-indigo-700">Deterministic recalculation</span>
          </div>
          <p className="mt-1">{roadmap.lastAdaptationDiff.summary}</p>
        </div>
      )}

      {/* Up Next Spotlight */}
      {roadmap.upNext ? (
        <section
          aria-labelledby="up-next-heading"
          className="rounded-xl border-2 border-indigo-500 bg-white p-5 shadow-sm"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-indigo-600 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-white">
                  Up Next · Wave {roadmap.upNext.wave}
                </span>
                <ClassificationBadge classification={roadmap.upNext.classification} />
                <span className="text-xs text-slate-500">
                  ~{roadmap.upNext.estimatedHours}h remaining
                  {roadmap.upNext.hoursSaved > 0
                    ? ` (${roadmap.upNext.hoursSaved}h saved from ${roadmap.upNext.matchedFromSkillName})`
                    : ''}
                </span>
              </div>
              <h2 id="up-next-heading" className="text-xl font-bold text-slate-900">
                {roadmap.upNext.skillName}
              </h2>
              {roadmap.upNext.bridgeSummary && (
                <p className="max-w-3xl text-sm text-slate-600">{roadmap.upNext.bridgeSummary}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenMentor(roadmap.upNext!.skillId, roadmap.upNext!.skillName)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Open AI Mentor
              </button>
              <button
                type="button"
                disabled={busyStepId === roadmap.upNext.id}
                onClick={() => onCompleteStep(roadmap.upNext!.id)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {busyStepId === roadmap.upNext.id ? 'Updating...' : 'Mark Complete'}
              </button>
            </div>
          </div>
        </section>
      ) : (
        <section className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-950">
          <h2 className="text-lg font-bold">Goal Complete!</h2>
          <p className="mt-1 text-sm">
            Every required step in this roadmap is completed. Switch goals above or add advanced
            skills in Gap Analysis to adapt your path.
          </p>
        </section>
      )}

      {/* Prerequisite-Ordered Waves */}
      <section aria-labelledby="roadmap-waves-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="roadmap-waves-heading" className="text-lg font-bold text-slate-900">
              Prerequisite-Ordered Learning Path
            </h2>
            <p className="text-sm text-slate-600">
              Ordered by true dependency waves (Kotlin foundations always precede Android/Ktor,
              separating categorization from prerequisites).
            </p>
          </div>
        </div>

        <div className="space-y-5">
          {waves.map((waveNum) => {
            const waveSteps = roadmap.steps.filter((s) => s.wave === waveNum);
            return (
              <div key={waveNum} className="rounded-xl border border-slate-200 bg-white p-4">
                <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-500">
                  Wave {waveNum}{' '}
                  {waveNum === 1 ? '· Foundations & Quick Bridges' : '· Unlocks After Prerequisites'}
                </h3>
                <ul className="space-y-3">
                  {waveSteps.map((step: RoadmapStep) => (
                    <li
                      key={step.id}
                      className={`flex flex-col justify-between gap-3 rounded-lg border p-3.5 sm:flex-row sm:items-center ${
                        step.status === 'completed'
                          ? 'border-emerald-200 bg-emerald-50/40'
                          : step.status === 'locked'
                            ? 'border-slate-200 bg-slate-50/70'
                            : 'border-indigo-200 bg-white'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-900">{step.skillName}</span>
                          <StepStatusBadge status={step.status} />
                          <ClassificationBadge classification={step.classification} />
                          {step.categoryName && (
                            <span className="text-xs text-slate-500">
                              Category: {step.categoryName}
                            </span>
                          )}
                        </div>
                        {step.bridgeSummary && (
                          <p className="text-xs text-slate-600">{step.bridgeSummary}</p>
                        )}
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                          <span>
                            {step.status === 'completed'
                              ? '0h left (Completed)'
                              : `~${step.estimatedHours}h study`}
                          </span>
                          {step.transferCredit > 0 && (
                            <span className="text-sky-700">
                              +{step.transferCredit.toFixed(2)} transfer credit from{' '}
                              {step.matchedFromSkillName}
                            </span>
                          )}
                          {step.prerequisiteNames.length > 0 && (
                            <span className="inline-flex items-center gap-1">
                              {step.status === 'locked' && (
                                <Lock className="h-3 w-3 text-slate-400" aria-hidden="true" />
                              )}
                              Requires: {step.prerequisiteNames.join(', ')}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenMentor(step.skillId, step.skillName)}
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Mentor Bridge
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
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
