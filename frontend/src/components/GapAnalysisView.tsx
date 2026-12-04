import { useState, type FormEvent } from 'react';
import { Plus, Sparkles, Trash2 } from 'lucide-react';
import type { GapAnalysisResult, LearningGoal, SkillNode } from '@proxygap/shared';
import { ClassificationBadge, PROFICIENCY_LABELS } from './StatusBadges.tsx';

interface Props {
  gapAnalysis: GapAnalysisResult;
  activeGoal: LearningGoal;
  allSkills: SkillNode[];
  onAddSkillToGoal: (skillId: number, requiredLevel: number) => Promise<void>;
  onRemoveSkillFromGoal: (skillId: number) => Promise<void>;
  onOpenMentor: (skillId: number, skillName: string) => void;
}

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

  const effectiveSelectedId = existingIds.has(selectedSkillId)
    ? (availableToAdd[0]?.id ?? 0)
    : selectedSkillId;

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
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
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
            <label htmlFor="goal-skill-select" className="mb-1 block text-xs font-semibold text-slate-700">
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
            <label htmlFor="goal-req-level" className="mb-1 block text-xs font-semibold text-slate-700">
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

      {/* Gap Analysis Comparison Table */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <caption className="border-b border-slate-200 bg-slate-50 px-5 py-3 text-left text-sm font-semibold text-slate-800">
              Dart → {gapAnalysis.targetStack} Skill Gap Matrix ({gapAnalysis.totalRequiredSkills}{' '}
              skills · {gapAnalysis.totalEstimatedHours}h remaining · {gapAnalysis.totalHoursSaved}h
              saved via transfer)
            </caption>
            <thead className="border-b border-slate-200 bg-slate-50/60 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th scope="col" className="px-4 py-3">Target Skill</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3">Current → Target</th>
                <th scope="col" className="px-4 py-3">Dart Transfer Credit</th>
                <th scope="col" className="px-4 py-3">Effective Gap</th>
                <th scope="col" className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {gapAnalysis.items.map((item) => (
                <tr key={item.skillId} className="hover:bg-slate-50/60">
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
                  <td className="px-4 py-3 text-slate-700">
                    Lv {item.currentLevel} → Lv {item.requiredLevel}
                  </td>
                  <td className="px-4 py-3">
                    {item.transferCredit > 0 ? (
                      <div>
                        <span className="font-medium text-sky-700">
                          -{item.transferCredit.toFixed(2)} ({item.matchedFromSkillName})
                        </span>
                        <div className="text-xs text-slate-500">Saves {item.hoursSaved}h</div>
                      </div>
                    ) : (
                      <span className="text-slate-400">None</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {item.effectiveGap === 0
                      ? '0 (Covered)'
                      : `${item.effectiveGap} (~${item.estimatedHours}h)`}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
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
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
