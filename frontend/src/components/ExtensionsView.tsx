import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, Code2, GitFork, HelpCircle, Sparkles } from 'lucide-react';
import type {
  PrerequisiteEdge,
  QuizQuestion,
  RoadmapResult,
  SkillNode,
  TransferBridge,
  TranslateResult,
} from '@proxygap/shared';
import { api, type QuizSubmitResponse } from '../api/client.ts';
import { AiThinkingPanel, CodeSnippetCard } from './StatusBadges.tsx';

interface Props {
  profileId: string;
  allSkills: SkillNode[];
  edges: PrerequisiteEdge[];
  bridges: TransferBridge[];
  roadmap: RoadmapResult;
  onQuizCalibrated: () => Promise<void>;
  onOpenMentor: (skillId: number, skillName: string) => void;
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
  bridges,
  roadmap,
  onQuizCalibrated,
  onOpenMentor,
}: Props) {
  // Extension A: Live Dart -> Kotlin Translator
  const [dartInput, setDartInput] = useState(PRESET_SNIPPETS['Null Safety']);
  const [translation, setTranslation] = useState<TranslateResult | null>(null);
  const [translating, setTranslating] = useState(false);

  // Extension B: Graph View Mode + Selected Node
  const [graphMode, setGraphMode] = useState<'prerequisites' | 'taxonomy'>('prerequisites');
  const [selectedNodeId, setSelectedNodeId] = useState<number>(
    () => roadmap.upNext?.skillId ?? roadmap.steps[0]?.skillId ?? 5001,
  );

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

  const skillsById = new Map(allSkills.map((s) => [s.id, s]));
  const waves = Array.from(new Set(roadmap.steps.map((s) => s.wave))).sort((a, b) => a - b);

  // Build SVG node coordinates for Extension B
  const sourceSkills = [
    { id: 186, name: 'Dart (Lv 4)', x: 20, y: 40 },
    { id: 42, name: 'Flutter (Lv 3)', x: 20, y: 120 },
    { id: 377, name: 'REST API (Lv 3)', x: 20, y: 200 },
  ];

  const nodePositions = new Map<number, { x: number; y: number; label: string; status: string }>();
  waves.forEach((w, wIdx) => {
    const stepsInWave = roadmap.steps.filter((s) => s.wave === w);
    stepsInWave.forEach((step, sIdx) => {
      nodePositions.set(step.skillId, {
        x: 240 + wIdx * 210,
        y: 35 + sIdx * 64,
        label: step.skillName,
        status: step.status,
      });
    });
  });

  const svgHeight = Math.max(
    260,
    ...waves.map((w) => roadmap.steps.filter((s) => s.wave === w).length * 64 + 45),
  );
  const selectedStep = roadmap.steps.find((s) => s.skillId === selectedNodeId);
  const selectedNode = skillsById.get(selectedNodeId);

  return (
    <div className="space-y-8">
      {/* Extension A: Dart <-> Kotlin Translator */}
      <section
        aria-labelledby="ext-translator-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              id="ext-translator-heading"
              className="flex items-center gap-2 text-lg font-bold text-slate-900"
            >
              <Code2 className="h-5 w-5 text-indigo-600" aria-hidden="true" />
              Extension A · Live Dart ↔ Kotlin Idiom Translator
            </h2>
            <p className="text-sm text-slate-600">
              Translate Dart snippets into idiomatic Kotlin with construct-level annotations (Gemini
              + deterministic fallback).
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(PRESET_SNIPPETS).map(([label, snippet]) => (
              <button
                key={label}
                type="button"
                onClick={() => setDartInput(snippet)}
                className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleTranslate} className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div>
            <label
              htmlFor="dart-translator-input"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Dart Source
            </label>
            <textarea
              id="dart-translator-input"
              rows={5}
              value={dartInput}
              onChange={(e) => setDartInput(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3.5 font-mono text-xs text-sky-200"
            />
            <button
              type="submit"
              disabled={translating}
              className="mt-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              {translating ? 'Translating...' : 'Translate to Kotlin'}
            </button>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
              <span>Idiomatic Kotlin Output</span>
              {translation && (
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    translation.degraded
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {translation.degraded ? 'Deterministic Fallback' : 'Gemini Live'}
                </span>
              )}
            </div>
            {translating ? (
              <AiThinkingPanel
                title="Dart → Kotlin Idiom Translator"
                steps={[
                  'Tokenizing Dart syntax & async/null-safety patterns…',
                  'Mapping constructs to idiomatic Kotlin expressions…',
                  'Annotating semantic differences…',
                ]}
              />
            ) : (
              <CodeSnippetCard
                label="Kotlin Result"
                accent="kotlin"
                code={translation?.kotlinCode ?? '// Click "Translate to Kotlin" to inspect idioms'}
              />
            )}
            {translation && (
              <ul className="space-y-1">
                {translation.highlights.map((h, i) => (
                  <li key={i} className="text-xs text-slate-700">
                    <code className="rounded bg-slate-100 px-1 font-semibold">
                      {h.dartConstruct}
                    </code>{' '}
                    <ArrowRight className="inline h-3 w-3 text-slate-400" aria-hidden="true" />{' '}
                    <code className="rounded bg-indigo-50 px-1 font-semibold text-indigo-800">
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

      {/* Extension B: Interactive SVG Dependency & Transfer Graph */}
      <section
        aria-labelledby="ext-graph-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="ext-graph-heading"
              className="flex items-center gap-2 text-lg font-bold text-slate-900"
            >
              <GitFork className="h-5 w-5 text-indigo-600" aria-hidden="true" />
              Extension B · Interactive Dependency &amp; Transfer Graph
            </h2>
            <p className="text-sm text-slate-600">
              Compare ProxyGap&apos;s true learning waves + Dart transfer bridges against the raw{' '}
              <code>skills.json</code> category tree. Click any node to inspect.
            </p>
          </div>

          <div
            role="group"
            aria-label="Graph perspective toggle"
            className="inline-flex rounded-lg border border-slate-300 bg-slate-50 p-0.5"
          >
            <button
              type="button"
              aria-pressed={graphMode === 'prerequisites'}
              onClick={() => setGraphMode('prerequisites')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                graphMode === 'prerequisites'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              True Prerequisites &amp; Transfers
            </button>
            <button
              type="button"
              aria-pressed={graphMode === 'taxonomy'}
              onClick={() => setGraphMode('taxonomy')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                graphMode === 'taxonomy'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              Raw skills.json Taxonomy
            </button>
          </div>
        </div>

        {graphMode === 'prerequisites' ? (
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-950 p-3 lg:col-span-9">
              <svg
                role="img"
                aria-label="Interactive Dart-to-Kotlin transfer and prerequisite graph"
                viewBox={`0 0 ${Math.max(760, 240 + waves.length * 210 + 40)} ${svgHeight}`}
                className="min-w-[680px] w-full"
              >
                {/* Transfer bridges (cyan dashed) */}
                {bridges.map((b) => {
                  const src = sourceSkills.find((s) => s.id === b.fromSkillId);
                  const dst = nodePositions.get(b.toSkillId);
                  if (!src || !dst) return null;
                  return (
                    <path
                      key={`bridge-${b.id}`}
                      d={`M ${src.x + 145} ${src.y + 18} C ${src.x + 195} ${src.y + 18}, ${dst.x - 45} ${dst.y + 18}, ${dst.x} ${dst.y + 18}`}
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="1.75"
                      strokeDasharray="4 4"
                      opacity="0.7"
                    />
                  );
                })}

                {/* Prerequisite edges (indigo solid) */}
                {edges.map((e) => {
                  const from = nodePositions.get(e.prerequisiteSkillId);
                  const to = nodePositions.get(e.skillId);
                  if (!from || !to) return null;
                  return (
                    <path
                      key={`edge-${e.prerequisiteSkillId}-${e.skillId}`}
                      d={`M ${from.x + 175} ${from.y + 18} C ${from.x + 200} ${from.y + 18}, ${to.x - 25} ${to.y + 18}, ${to.x} ${to.y + 18}`}
                      fill="none"
                      stroke="#818cf8"
                      strokeWidth="2"
                      opacity="0.85"
                    />
                  );
                })}

                {/* Existing Dart/Flutter Source Nodes */}
                {sourceSkills.map((s) => (
                  <g key={s.id} transform={`translate(${s.x}, ${s.y})`}>
                    <rect
                      width="145"
                      height="36"
                      rx="8"
                      fill="#0c4a6e"
                      stroke="#38bdf8"
                      strokeWidth="1.5"
                    />
                    <text
                      x="72.5"
                      y="22"
                      textAnchor="middle"
                      fill="#e0f2fe"
                      fontSize="11"
                      fontWeight="700"
                    >
                      {s.name}
                    </text>
                  </g>
                ))}

                {/* Topological Roadmap Nodes */}
                {Array.from(nodePositions.entries()).map(([id, pos]) => {
                  const isSelected = id === selectedNodeId;
                  const fill =
                    pos.status === 'completed'
                      ? '#065f46'
                      : pos.status === 'locked'
                        ? '#1e293b'
                        : '#312e81';
                  const stroke = isSelected
                    ? '#facc15'
                    : pos.status === 'completed'
                      ? '#34d399'
                      : pos.status === 'locked'
                        ? '#475569'
                        : '#818cf8';
                  const shortLabel =
                    pos.label.length > 22 ? `${pos.label.slice(0, 21)}…` : pos.label;
                  return (
                    <g
                      key={id}
                      transform={`translate(${pos.x}, ${pos.y})`}
                      onClick={() => setSelectedNodeId(id)}
                      className="cursor-pointer"
                    >
                      <rect
                        width="175"
                        height="36"
                        rx="8"
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={isSelected ? '2.5' : '1.5'}
                      />
                      <text
                        x="87.5"
                        y="22"
                        textAnchor="middle"
                        fill="#f8fafc"
                        fontSize="11"
                        fontWeight="600"
                      >
                        {shortLabel}
                      </text>
                    </g>
                  );
                })}
              </svg>
              <div className="mt-2.5 flex flex-wrap gap-4 px-1 text-[11px] text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-4 border-t-2 border-dashed border-sky-400" />
                  Dart Transfer Bridge
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-4 bg-indigo-400" />
                  Prerequisite Edge
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-emerald-700 ring-1 ring-emerald-400" />
                  Completed
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-indigo-900 ring-2 ring-yellow-400" />
                  Selected Node
                </span>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 lg:col-span-3">
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Selected Graph Node
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  {selectedStep?.skillName ?? selectedNode?.name ?? 'Select a node'}
                </h3>
                {selectedStep ? (
                  <div className="space-y-1.5 text-xs text-slate-600">
                    <p>
                      <strong>Wave:</strong> {selectedStep.wave} ({selectedStep.status})
                    </p>
                    {selectedStep.matchedFromSkillName && (
                      <p className="text-sky-700">
                        <strong>Transfer Bridge:</strong> +{selectedStep.transferCredit} from{' '}
                        {selectedStep.matchedFromSkillName}
                      </p>
                    )}
                    {selectedStep.prerequisiteNames.length > 0 && (
                      <p>
                        <strong>Requires:</strong> {selectedStep.prerequisiteNames.join(', ')}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-slate-600">Click any node in the graph to inspect.</p>
                )}
              </div>

              {selectedStep && (
                <button
                  type="button"
                  onClick={() => onOpenMentor(selectedStep.skillId, selectedStep.skillName)}
                  className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Inspect in AI Mentor
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-4">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-800">
              Why ProxyGap Never Uses skills.json parent_id as Prerequisites
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-sm font-semibold">
              <span className="rounded-lg border border-slate-300 bg-white px-3 py-1.5">
                Android (id: 110, parent: null)
              </span>
              <ArrowRight className="h-4 w-4 text-amber-700" aria-hidden="true" />
              <span className="rounded-lg border border-slate-300 bg-white px-3 py-1.5">
                Kotlin (id: 124, parent_id: 110)
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-700">
              In raw <code>skills.json</code>, <strong>Android</strong> is the parent category of{' '}
              <strong>Kotlin</strong>, and <strong>Kotlin</strong> has 0 child nodes. Switch back to{' '}
              <strong>True Prerequisites &amp; Transfers</strong> to see how ProxyGap corrects the
              order so Kotlin foundations precede Android.
            </p>
          </div>
        )}
      </section>

      {/* Extension C: Diagnostic Micro-Quiz */}
      <section
        aria-labelledby="ext-quiz-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <h2
          id="ext-quiz-heading"
          className="flex items-center gap-2 text-lg font-bold text-slate-900"
        >
          <HelpCircle className="h-5 w-5 text-indigo-600" aria-hidden="true" />
          Extension C · 3-Question Kotlin Calibration Micro-Quiz
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Verify what you already understand in Kotlin to automatically calibrate your profile and
          recalculate your roadmap.
        </p>

        <form onSubmit={handleQuizSubmit} className="mt-4 space-y-4">
          {questions.map((q, qIdx) => (
            <fieldset key={q.id} className="rounded-xl border border-slate-200 p-4">
              <legend className="px-1 text-sm font-bold text-slate-900">
                {qIdx + 1}. {q.prompt}
              </legend>
              <p className="mt-1 text-xs text-slate-500">{q.dartContext}</p>
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {q.options.map((opt, oIdx) => {
                  const selected = (answers[q.id] ?? -1) === oIdx;
                  return (
                    <label
                      key={oIdx}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 font-mono text-xs transition-colors ${
                        selected
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-950'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name={q.id}
                        checked={selected}
                        onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                        className="accent-indigo-600"
                      />
                      <span>{opt}</span>
                    </label>
                  );
                })}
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
