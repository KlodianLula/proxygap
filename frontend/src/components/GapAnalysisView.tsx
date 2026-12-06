import { Fragment, useState, type FormEvent } from 'react';
import { Code2, Plus, Sparkles, Trash2 } from 'lucide-react';
import type { GapAnalysisResult, GapClassification, LearningGoal, SkillNode } from '@proxygap/shared';
import { ClassificationBadge, CodeSnippetCard, PROFICIENCY_LABELS } from './StatusBadges.tsx';

interface Props {
  gapAnalysis: GapAnalysisResult;
  activeGoal: LearningGoal;
  allSkills: SkillNode[];
  onAddSkillToGoal: (skillId: number, requiredLevel: number) => Promise<void>;
  onRemoveSkillFromGoal: (skillId: number) => Promise<void>;
  onOpenMentor: (skillId: number, skillName: string) => void;
}

type FilterOption = 'all' | GapClassification;

export function GapAnalysisView({
  gapAnalysis,
  activeGoal,
  allSkills,
  onAddSkillToGoal,
  onRemoveSkillFromGoal,
  onOpenMentor,
}: Props) {
  const existingIds = new Set(activeGoal.skills.map((s) => s.skillId));
  const availableToAdd = allSkills.filter((s) => !existingIds.has(s.id));

  const [selectedSkillId, setSelectedSkillId] = useState<number>(
    () => availableToAdd.find((s) => s.id === 80)?.id ?? availableToAdd[0]?.id ?? 0,
  );
  const [requiredLevel, setRequiredLevel] = useState<number>(2);
  const [submitting, setSubmitting] = useState(false);
  const [filter, setFilter] = useState<FilterOption>('all');
  const [previewSkillId, setPreviewSkillId] = useState<number | null>(null);

  const effectiveSelectedId = existingIds.has(selectedSkillId)
    ? (availableToAdd[0]?.id ?? 0)
    : selectedSkillId;

  const counts = {
    all: gapAnalysis.items.length,
    direct_transfer: gapAnalysis.items.filter((i) => i.classification === 'direct_transfer').length,
    adaptable: gapAnalysis.items.filter((i) => i.classification === 'adaptable').length,
    net_new: gapAnalysis.items.filter((i) => i.classification === 'net_new').length,
    covered: gapAnalysis.items.filter((i) => i.classification === 'covered').length,
  };

  const visibleItems =
    filter === 'all'
      ? gapAnalysis.items
      : gapAnalysis.items.filter((i) => i.classification === filter);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    if (!effectiveSelectedId) return;
    setSubmitting(true);
    try {
      await onAddSkillToGoal(effectiveSelectedId, requiredLevel);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Add Additional Skill to Goal */}
      <section
        aria-labelledby="add-goal-skill-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <h2 id="add-goal-skill-heading" className="text-base font-bold text-slate-900">
          Customize Target Goal Skills (Starting from skills.json)
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Add or remove any skill from the 100-node <code>skills.json</code> graph or granular
          overlay to immediately recalculate gaps and adapt your roadmap.
        </p>

        <form onSubmit={handleAdd} className="mt-4 flex flex-wrap items-end gap-3">
          <div className="min-w-60 flex-1">
            <label
              htmlFor="goal-skill-select"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Skill to Add to &ldquo;{activeGoal.title}&rdquo;
            </label>
            <select
              id="goal-skill-select"
              name="skillId"
              value={effectiveSelectedId}
              onChange={(e) => setSelectedSkillId(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              {availableToAdd.map((skill) => (
                <option key={skill.id} value={skill.id}>
                  {skill.name} ({skill.source})
                </option>
              ))}
            </select>
          </div>

          <div className="w-44">
            <label
              htmlFor="goal-req-level"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Target Level
            </label>
            <select
              id="goal-req-level"
              name="requiredLevel"
              value={requiredLevel}
              onChange={(e) => setRequiredLevel(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              {[1, 2, 3, 4].map((lvl) => (
                <option key={lvl} value={lvl}>
                  {PROFICIENCY_LABELS[lvl]}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={submitting || !effectiveSelectedId}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {submitting ? 'Adding...' : 'Add Skill to Goal'}
          </button>
        </form>
      </section>

      {/* Filter Pills + Gap Matrix */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3.5">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Dart → {gapAnalysis.targetStack} Skill Gap Matrix
            </h2>
            <p className="text-xs text-slate-600">
              {gapAnalysis.totalRequiredSkills} skills · {gapAnalysis.totalEstimatedHours}h
              remaining · {gapAnalysis.totalHoursSaved}h saved via Dart transfer credit
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter gaps by type">
            {(
              [
                ['all', `All (${counts.all})`],
                ['direct_transfer', `Quick Bridge (${counts.direct_transfer})`],
                ['adaptable', `Adaptable (${counts.adaptable})`],
                ['net_new', `Net-New (${counts.net_new})`],
                ['covered', `Covered (${counts.covered})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={filter === key}
                onClick={() => setFilter(key)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  filter === key
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <caption className="sr-only">
              Dart to {gapAnalysis.targetStack} Skill Gap Matrix
            </caption>
            <thead className="border-b border-slate-200 bg-slate-50/60 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Target Skill
                </th>
                <th scope="col" className="px-4 py-3">
                  Status
                </th>
                <th scope="col" className="px-4 py-3">
                  Coverage &amp; Transfer Visual
                </th>
                <th scope="col" className="px-4 py-3">
                  Dart Transfer Credit
                </th>
                <th scope="col" className="px-4 py-3">
                  Effective Gap
                </th>
                <th scope="col" className="px-4 py-3">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {visibleItems.map((item) => {
                const currentPct = Math.min(
                  100,
                  Math.round((item.currentLevel / item.requiredLevel) * 100),
                );
                const transferPct = Math.min(
                  100 - currentPct,
                  Math.round((item.transferCredit / item.requiredLevel) * 100),
                );
                const gapPct = Math.max(0, 100 - currentPct - transferPct);
                const hasSnippet = Boolean(item.dartSnippet && item.kotlinSnippet);
                const isPreviewing = previewSkillId === item.skillId;

                return (
                  <Fragment key={item.skillId}>
                    <tr className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{item.skillName}</div>
                        <div className="text-xs text-slate-500">
                          {item.categoryName ? `Category: ${item.categoryName}` : 'Top-level skill'}
                          {item.isCustomAdded ? ' · Custom Goal Addition' : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <ClassificationBadge classification={item.classification} />
                      </td>
                      <td className="min-w-44 px-4 py-3">
                        <div className="mb-1 flex justify-between text-[11px] font-medium text-slate-600">
                          <span>Lv {item.currentLevel}</span>
                          <span>Target Lv {item.requiredLevel}</span>
                        </div>
                        <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          {currentPct > 0 && (
                            <div
                              className="bg-emerald-500"
                              style={{ width: `${currentPct}%` }}
                              title={`Current level: ${item.currentLevel}`}
                            />
                          )}
                          {transferPct > 0 && (
                            <div
                              className="bg-sky-400"
                              style={{ width: `${transferPct}%` }}
                              title={`Dart transfer credit: +${item.transferCredit}`}
                            />
                          )}
                          {gapPct > 0 && (
                            <div
                              className="bg-amber-400"
                              style={{ width: `${gapPct}%` }}
                              title={`Remaining gap: ${item.effectiveGap}`}
                            />
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {item.transferCredit > 0 ? (
                          <div>
                            <span className="font-semibold text-sky-700">
                              -{item.transferCredit.toFixed(2)} ({item.matchedFromSkillName})
                            </span>
                            <div className="text-xs text-slate-500">Saves {item.hoursSaved}h</div>
                          </div>
                        ) : (
                          <span className="text-slate-400">None</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {item.effectiveGap === 0
                          ? '0 (Covered)'
                          : `${item.effectiveGap} (~${item.estimatedHours}h)`}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {hasSnippet && (
                            <button
                              type="button"
                              aria-expanded={isPreviewing}
                              onClick={() =>
                                setPreviewSkillId(isPreviewing ? null : item.skillId)
                              }
                              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                              {isPreviewing ? 'Hide' : 'Diff'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onOpenMentor(item.skillId, item.skillName)}
                            className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
                          >
                            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                            Bridge
                          </button>
                          <button
                            type="button"
                            aria-label={`Remove ${item.skillName} from goal`}
                            onClick={() => onRemoveSkillFromGoal(item.skillId)}
                            className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                    {hasSnippet && isPreviewing && (
                      <tr className="bg-slate-50/70">
                        <td colSpan={6} className="px-4 py-3">
                          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                            <CodeSnippetCard
                              label={`Dart (${item.matchedFromSkillName ?? 'Existing'})`}
                              accent="dart"
                              code={item.dartSnippet!}
                            />
                            <CodeSnippetCard
                              label="Kotlin Target"
                              accent="kotlin"
                              code={item.kotlinSnippet!}
                            />
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
