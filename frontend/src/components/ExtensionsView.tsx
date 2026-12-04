import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, Code2, GitFork, HelpCircle } from 'lucide-react';
import type {
  PrerequisiteEdge,
  QuizQuestion,
  RoadmapResult,
  SkillNode,
  TranslateResult,
} from '@proxygap/shared';
import { api, type QuizSubmitResponse } from '../api/client.ts';

interface Props {
  profileId: string;
  allSkills: SkillNode[];
  edges: PrerequisiteEdge[];
  roadmap: RoadmapResult;
  onQuizCalibrated: () => Promise<void>;
}

const PRESET_SNIPPETS: Record<string, string> = {
  'Null Safety': `final String? name = user?.name;\nfinal display = name ?? 'Guest';`,
  'Async Future': `Future<String> fetchName(String id) async {\n  final data = await api.getUser(id);\n  return data.name;\n}`,
  'Expression Arrow': `String badge(int score) => score >= 80 ? 'Pass' : 'Retry';`,
};

export function ExtensionsView({
  profileId,
  allSkills,
  edges,
  roadmap,
  onQuizCalibrated,
}: Props) {
  // Extension A: Live Dart -> Kotlin Translator
  const [dartInput, setDartInput] = useState(PRESET_SNIPPETS['Null Safety']);
  const [translation, setTranslation] = useState<TranslateResult | null>(null);
  const [translating, setTranslating] = useState(false);

  // Extension C: Diagnostic Micro-Quiz
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizResult, setQuizResult] = useState<QuizSubmitResponse | null>(null);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);

  useEffect(() => {
    void api.getQuiz(profileId).then((res) => setQuestions(res.questions));
  }, [profileId]);

  async function handleTranslate(e: FormEvent) {
    e.preventDefault();
    if (!dartInput.trim()) return;
    setTranslating(true);
    try {
      const res = await api.translateDartToKotlin(profileId, dartInput);
      setTranslation(res);
    } finally {
      setTranslating(false);
    }
  }

  async function handleQuizSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmittingQuiz(true);
    try {
      const payload = questions.map((q) => ({
        questionId: q.id,
        selectedIndex: answers[q.id] ?? 0,
      }));
      const res = await api.submitQuiz(profileId, payload);
      setQuizResult(res);
      await onQuizCalibrated();
    } finally {
      setSubmittingQuiz(false);
    }
  }

  const kotlinNode = allSkills.find((s) => s.id === 124);
  const androidNode = allSkills.find((s) => s.id === 110);
  const kotlinPrereqCount = edges.filter((e) => e.skillId === 124).length;

  return (
    <div className="space-y-8">
      {/* Extension A: Dart <-> Kotlin Translator */}
      <section
        aria-labelledby="ext-translator-heading"
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="ext-translator-heading" className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Code2 className="h-5 w-5 text-indigo-600" aria-hidden="true" />
              Extension A · Live Dart ↔ Kotlin Idiom Translator
            </h2>
            <p className="text-sm text-slate-600">
              Paste Dart code to translate into idiomatic Kotlin with construct-level annotations
              (Gemini + deterministic fallback).
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(PRESET_SNIPPETS).map(([label, snippet]) => (
              <button
                key={label}
                type="button"
                onClick={() => setDartInput(snippet)}
                className="rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleTranslate} className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div>
            <label htmlFor="dart-translator-input" className="mb-1 block text-xs font-semibold text-slate-700">
              Dart Source
            </label>
            <textarea
              id="dart-translator-input"
              rows={5}
              value={dartInput}
              onChange={(e) => setDartInput(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-950 p-3 font-mono text-xs text-sky-200"
            />
            <button
              type="submit"
              disabled={translating}
              className="mt-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              {translating ? 'Translating...' : 'Translate to Kotlin'}
            </button>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs font-semibold text-slate-700">
              <span>Idiomatic Kotlin Output</span>
              {translation && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] ${
                    translation.degraded
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {translation.degraded ? 'Deterministic Fallback' : 'Gemini Live'}
                </span>
              )}
            </div>
            <pre className="min-h-[124px] overflow-x-auto rounded-lg border border-slate-300 bg-slate-950 p-3 font-mono text-xs text-emerald-200">
              <code>
                {translation?.kotlinCode ?? '// Click "Translate to Kotlin" to inspect idioms'}
              </code>
            </pre>
            {translation && (
              <ul className="mt-2 space-y-1">
                {translation.highlights.map((h, i) => (
                  <li key={i} className="text-xs text-slate-700">
                    <code className="rounded bg-slate-100 px-1">{h.dartConstruct}</code>{' '}
                    <ArrowRight className="inline h-3 w-3 text-slate-400" aria-hidden="true" />{' '}
                    <code className="rounded bg-indigo-50 px-1 text-indigo-800">
                      {h.kotlinEquivalent}
                    </code>{' '}
                    — {h.note}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </form>
      </section>

      {/* Extension B: Category vs Prerequisite & Transfer Graph */}
      <section
        aria-labelledby="ext-graph-heading"
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <h2 id="ext-graph-heading" className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <GitFork className="h-5 w-5 text-indigo-600" aria-hidden="true" />
          Extension B · Taxonomy Category vs. Prerequisite & Transfer Graph
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          In <code>skills.json</code>, <strong>{androidNode?.name} (110)</strong> is listed as{' '}
          <code>parent_id</code> of <strong>{kotlinNode?.name} (124)</strong>. ProxyGap separates
          domain categorization from true learning order ({kotlinPrereqCount} Kotlin foundations
          first).
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Raw skills.json Hierarchy (Categorization Only)
            </div>
            <div className="mt-3 flex items-center gap-3 text-sm font-medium">
              <span className="rounded-lg border border-slate-300 bg-white px-3 py-1.5">
                Android (110)
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
              <span className="rounded-lg border border-slate-300 bg-white px-3 py-1.5">
                Kotlin (124)
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-600">
              If followed blindly, a developer would be told to learn Android before Kotlin syntax.
            </p>
          </div>

          <div className="rounded-lg border border-indigo-200 bg-indigo-50/50 p-4">
            <div className="text-xs font-bold uppercase tracking-wider text-indigo-700">
              ProxyGap Topological Waves + Dart Bridges
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-semibold">
              {roadmap.steps.slice(0, 5).map((s, idx) => (
                <span key={s.id} className="inline-flex items-center gap-1.5">
                  <span className="rounded-lg border border-indigo-300 bg-white px-2.5 py-1 text-indigo-950">
                    W{s.wave}: {s.skillName}
                  </span>
                  {idx < Math.min(roadmap.steps.length, 5) - 1 && (
                    <ArrowRight className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
                  )}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Extension C: Diagnostic Micro-Quiz */}
      <section
        aria-labelledby="ext-quiz-heading"
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <h2 id="ext-quiz-heading" className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <HelpCircle className="h-5 w-5 text-indigo-600" aria-hidden="true" />
          Extension C · 3-Question Kotlin Calibration Micro-Quiz
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Verify what you already understand in Kotlin to automatically calibrate your profile and
          recalculate your roadmap.
        </p>

        <form onSubmit={handleQuizSubmit} className="mt-4 space-y-4">
          {questions.map((q, qIdx) => (
            <fieldset key={q.id} className="rounded-lg border border-slate-200 p-4">
              <legend className="px-1 text-sm font-semibold text-slate-900">
                {qIdx + 1}. {q.prompt}
              </legend>
              <p className="mt-1 text-xs text-slate-500">{q.dartContext}</p>
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {q.options.map((opt, oIdx) => (
                  <label
                    key={oIdx}
                    className="flex cursor-pointer items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-xs font-mono hover:bg-slate-50"
                  >
                    <input
                      type="radio"
                      name={q.id}
                      checked={(answers[q.id] ?? -1) === oIdx}
                      onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                      className="accent-indigo-600"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}

          <button
            type="submit"
            disabled={submittingQuiz || questions.length === 0}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {submittingQuiz ? 'Calibrating Roadmap...' : 'Submit & Calibrate Roadmap'}
          </button>
        </form>

        {quizResult && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
            <div className="flex items-center gap-2 font-bold">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Score: {quizResult.score} / {quizResult.total} — Roadmap Recalibrated!
            </div>
            <ul className="mt-2 space-y-1 text-xs">
              {quizResult.results.map((r) => (
                <li key={r.questionId}>
                  <strong>{r.skillName}:</strong> {r.correct ? 'Correct' : 'Needs study'} —{' '}
                  {r.explanation}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
