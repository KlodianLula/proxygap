import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AlertTriangle, CheckCircle2, Cpu, RefreshCw, Sparkles, X } from 'lucide-react';
import type { MentorMode, MentorResponse } from '@proxygap/shared';
import { api } from '../api/client.ts';

interface Props {
  open: boolean;
  profileId: string;
  skillId: number;
  skillName: string;
  simulateAiFailure: boolean;
  onToggleSimulateFailure: (next: boolean) => Promise<void>;
  onCompleteSkillStep: (skillId: number) => Promise<void>;
  onClose: () => void;
}

export function MentorDrawer({
  open,
  profileId,
  skillId,
  skillName,
  simulateAiFailure,
  onToggleSimulateFailure,
  onCompleteSkillStep,
  onClose,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [activeTab, setActiveTab] = useState<MentorMode>('explain');
  const [response, setResponse] = useState<MentorResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [codeSubmission, setCodeSubmission] = useState('');
  const [coachQuestion, setCoachQuestion] = useState('');
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setActiveTab('explain');
    setShowHint(false);
    void loadMode('explain', false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, skillId, simulateAiFailure]);

  async function loadMode(mode: MentorMode, forceRefresh: boolean) {
    setLoading(true);
    setErrorMsg(null);
    try {
      let res: MentorResponse;
      if (mode === 'explain') {
        res = await api.mentorExplain(profileId, skillId, forceRefresh);
      } else if (mode === 'exercise') {
        res = await api.mentorExercise(profileId, skillId, forceRefresh);
        if (res.data.starterCode && !codeSubmission) {
          setCodeSubmission(res.data.starterCode);
        }
      } else if (mode === 'coach') {
        res = await api.mentorCoach(profileId, coachQuestion || undefined);
      } else {
        return;
      }
      setResponse(res);
      if (res.data.starterCode && codeSubmission.trim() === '') {
        setCodeSubmission(res.data.starterCode);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load AI Mentor');
    } finally {
      setLoading(false);
    }
  }

  async function handleReviewSubmit(e: FormEvent) {
    e.preventDefault();
    if (!codeSubmission.trim()) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const prompt = response?.data.exercisePrompt ?? `Practice exercise for ${skillName}`;
      const res = await api.mentorReview(profileId, skillId, prompt, codeSubmission);
      setResponse(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to review code');
    } finally {
      setLoading(false);
    }
  }

  async function handleCoachSubmit(e: FormEvent) {
    e.preventDefault();
    await loadMode('coach', true);
  }

  function handleTabClick(mode: MentorMode) {
    setActiveTab(mode);
    if (mode !== 'review') {
      void loadMode(mode, false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="mentor-drawer-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="m-0 ml-auto h-full max-h-full w-full max-w-2xl border-l border-slate-200 bg-white p-0 text-slate-900 shadow-2xl"
    >
      <div className="flex h-full flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 bg-slate-900 px-5 py-4 text-white">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Contrastive Dart → Kotlin Mentor
            </div>
            <h1 id="mentor-drawer-title" className="mt-0.5 text-lg font-bold">
              {skillName}
            </h1>
          </div>
          <button
            type="button"
            aria-label="Close AI Mentor"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* AI Resilience Status + Simulate Outage Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-5 py-2.5 text-xs">
          <div className="flex items-center gap-2" role="status" aria-live="polite">
            {response?.degraded ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 font-semibold text-amber-900">
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                Resilient Fallback Active
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-900">
                <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                {response?.source === 'cache' ? 'Cached Gemini Response' : 'Gemini Live Ready'}
              </span>
            )}
            {response?.fallbackReason && (
              <span className="text-slate-600">{response.fallbackReason}</span>
            )}
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-slate-700">
            <input
              type="checkbox"
              checked={simulateAiFailure}
              onChange={(e) => onToggleSimulateFailure(e.target.checked)}
              className="h-4 w-4 accent-amber-600"
            />
            Simulate AI Outage
          </label>
        </div>

        {/* Mode Tabs */}
        <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 px-5 pt-2">
          {(
            [
              ['explain', 'Dart Bridge Explain'],
              ['exercise', 'Practice Exercise'],
              ['review', 'Review My Code'],
              ['coach', 'Next-Step Coach'],
            ] as const
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => handleTabClick(mode)}
              className={`border-b-2 px-3 py-2 text-xs font-semibold transition-colors ${
                activeTab === mode
                  ? 'border-indigo-600 text-indigo-700'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => loadMode(activeTab === 'review' ? 'explain' : activeTab, true)}
            className="ml-auto inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {loading && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
              Generating Dart-to-Kotlin guidance...
            </div>
          )}

          {errorMsg && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
              {errorMsg}
            </div>
          )}

          {!loading && response && activeTab === 'explain' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4">
                <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-800">
                  Mental Model Anchor (From Your Dart Knowledge)
                </h2>
                <p className="mt-1 text-sm text-indigo-950">{response.data.mentalModelAnchor}</p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-slate-200 bg-slate-950 p-3 text-slate-100">
                  <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-sky-400">
                    Dart (What You Know)
                  </div>
                  <pre className="overflow-x-auto text-xs leading-relaxed">
                    <code>{response.data.dartCode}</code>
                  </pre>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-950 p-3 text-slate-100">
                  <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                    Kotlin (Target Idiom)
                  </div>
                  <pre className="overflow-x-auto text-xs leading-relaxed">
                    <code>{response.data.kotlinCode}</code>
                  </pre>
                </div>
              </div>

              <div className="space-y-2 text-sm text-slate-700">
                <h3 className="font-bold text-slate-900">Key Differences</h3>
                <p>{response.data.dartComparison}</p>
                <p>{response.data.kotlinExplanation}</p>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900">Dart Developer Gotchas</h3>
                <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-slate-700">
                  {response.data.gotchas.map((g, idx) => (
                    <li key={idx}>{g}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {!loading && response && activeTab === 'exercise' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <h2 className="text-sm font-bold text-slate-900">Calibrated Kotlin Challenge</h2>
                <p className="mt-1.5 text-sm text-slate-700">{response.data.exercisePrompt}</p>
              </div>

              {response.data.starterCode && (
                <div className="rounded-lg bg-slate-950 p-3.5 text-slate-100">
                  <div className="mb-1 text-xs font-semibold text-indigo-300">Starter Code</div>
                  <pre className="overflow-x-auto text-xs leading-relaxed">
                    <code>{response.data.starterCode}</code>
                  </pre>
                </div>
              )}

              {response.data.hint && (
                <div>
                  <button
                    type="button"
                    onClick={() => setShowHint((v) => !v)}
                    className="text-xs font-semibold text-indigo-700 hover:underline"
                  >
                    {showHint ? 'Hide Hint' : 'Show Dart-Bridge Hint'}
                  </button>
                  {showHint && (
                    <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                      {response.data.hint}
                    </p>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  if (response.data.starterCode) setCodeSubmission(response.data.starterCode);
                  setActiveTab('review');
                }}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Open in Code Reviewer
              </button>
            </div>
          )}

          {activeTab === 'review' && (
            <div className="space-y-4">
              <form onSubmit={handleReviewSubmit} className="space-y-3">
                <label htmlFor="kotlin-code-review" className="block text-sm font-bold text-slate-900">
                  Paste or Write Your Kotlin Solution
                </label>
                <p className="text-xs text-slate-600">
                  {response?.data.exercisePrompt ??
                    `Write an idiomatic Kotlin snippet for ${skillName}.`}
                </p>
                <textarea
                  id="kotlin-code-review"
                  rows={8}
                  value={codeSubmission}
                  onChange={(e) => setCodeSubmission(e.target.value)}
                  placeholder="val name = user?.name ?: &quot;Guest&quot;"
                  className="w-full rounded-lg border border-slate-300 bg-slate-950 p-3 font-mono text-xs text-slate-100"
                />
                <button
                  type="submit"
                  disabled={loading || !codeSubmission.trim()}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {loading ? 'Reviewing...' : 'Review My Kotlin Code'}
                </button>
              </form>

              {response?.mode === 'review' && response.data.reviewFeedback && (
                <div
                  className={`rounded-xl border p-4 ${
                    response.data.reviewPassed
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                      : 'border-amber-300 bg-amber-50 text-amber-950'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    {response.data.reviewPassed ? 'Passed Idiom Check!' : 'Needs Kotlin Adjustments'}
                  </div>
                  <p className="mt-1 text-sm">{response.data.reviewFeedback}</p>
                  {response.data.reviewPassed && (
                    <button
                      type="button"
                      onClick={() => onCompleteSkillStep(skillId)}
                      className="mt-3 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      Mark Roadmap Step Complete
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === 'coach' && (
            <div className="space-y-4">
              <form onSubmit={handleCoachSubmit} className="space-y-2">
                <label htmlFor="coach-question" className="block text-sm font-bold text-slate-900">
                  Ask Your Transition Coach
                </label>
                <div className="flex gap-2">
                  <input
                    id="coach-question"
                    type="text"
                    value={coachQuestion}
                    onChange={(e) => setCoachQuestion(e.target.value)}
                    placeholder="What should I focus on next after null safety?"
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                  >
                    Ask
                  </button>
                </div>
              </form>

              {response?.data.recommendedNextStep && (
                <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-950">
                  <div className="font-bold text-indigo-900">Recommended Next Step</div>
                  <p className="mt-1">{response.data.recommendedNextStep}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
