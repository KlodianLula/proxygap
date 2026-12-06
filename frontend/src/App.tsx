import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Compass,
  Cpu,
  Layers,
  Map as MapIcon,
  RotateCcw,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import type {
  ArchitectGoalResult,
  DeveloperProfile,
  GapAnalysisResult,
  LearningGoal,
  PrerequisiteEdge,
  RoadmapResult,
  SkillNode,
  TransferBridge,
} from '@proxygap/shared';
import { api, DEFAULT_PROFILE_ID, type HealthStatus } from './api/client.ts';
import { DashboardRoadmapView } from './components/DashboardRoadmapView.tsx';
import { ExtensionsView } from './components/ExtensionsView.tsx';
import { GapAnalysisView } from './components/GapAnalysisView.tsx';
import { MentorDrawer } from './components/MentorDrawer.tsx';
import { SkillProfileView } from './components/SkillProfileView.tsx';

type NavTab = 'roadmap' | 'gaps' | 'profile' | 'extensions';

const TAB_TITLES: Record<NavTab, string> = {
  roadmap: 'Dashboard & Roadmap | ProxyGap',
  gaps: 'Gap Analysis | ProxyGap',
  profile: 'Skill Profile | ProxyGap',
  extensions: 'Extensions Lab | ProxyGap',
};

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('roadmap');
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [profile, setProfile] = useState<DeveloperProfile | null>(null);
  const [goals, setGoals] = useState<LearningGoal[]>([]);
  const [allSkills, setAllSkills] = useState<SkillNode[]>([]);
  const [edges, setEdges] = useState<PrerequisiteEdge[]>([]);
  const [bridges, setBridges] = useState<TransferBridge[]>([]);
  const [gapAnalysis, setGapAnalysis] = useState<GapAnalysisResult | null>(null);
  const [roadmap, setRoadmap] = useState<RoadmapResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [busyStepId, setBusyStepId] = useState<string | null>(null);
  const [architectLoading, setArchitectLoading] = useState(false);
  const [architectResult, setArchitectResult] = useState<ArchitectGoalResult | null>(null);

  const [mentorTarget, setMentorTarget] = useState<{
    open: boolean;
    skillId: number;
    skillName: string;
  }>({
    open: false,
    skillId: 5001,
    skillName: 'Kotlin Null Safety & Type System',
  });

  useEffect(() => {
    document.title = TAB_TITLES[activeTab];
  }, [activeTab]);

  function notify(msg: string) {
    setToastMsg(msg);
  }

  const loadAll = useCallback(async () => {
    setErrorMsg(null);
    try {
      const [h, catalog, pRes, gRes, gapRes, rmRes] = await Promise.all([
        api.getHealth(),
        api.getSkillsCatalog(),
        api.getProfile(DEFAULT_PROFILE_ID),
        api.getGoals(),
        api.getGapAnalysis(DEFAULT_PROFILE_ID),
        api.getRoadmap(DEFAULT_PROFILE_ID),
      ]);
      setHealth(h);
      setAllSkills(catalog.skills);
      setEdges(catalog.edges);
      setBridges(catalog.bridges);
      setProfile(pRes.profile);
      setGoals(gRes.goals);
      setGapAnalysis(gapRes.gapAnalysis);
      setRoadmap(rmRes.roadmap);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load ProxyGap workspace');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function handleSwitchGoal(goalId: string) {
    if (!profile) return;
    setErrorMsg(null);
    try {
      const res = await api.updateGoal(profile.id, { goalId });
      setProfile(res.profile);
      setGapAnalysis(res.gapAnalysis);
      setRoadmap(res.roadmap);
      const gRes = await api.getGoals();
      setGoals(gRes.goals);
      if (res.diff?.summary) notify(res.diff.summary);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not switch goal');
    }
  }

  async function handleCompleteStep(stepId: string) {
    if (!profile) return;
    setBusyStepId(stepId);
    setErrorMsg(null);
    try {
      const res = await api.completeStep(profile.id, stepId);
      setProfile(res.profile);
      setGapAnalysis(res.gapAnalysis);
      setRoadmap(res.roadmap);
      if (res.diff?.summary) notify(res.diff.summary);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not complete step');
    } finally {
      setBusyStepId(null);
    }
  }

  async function handleAddGoalSkill(skillId: number, requiredLevel: number) {
    if (!profile) return;
    const res = await api.updateGoal(profile.id, {
      addSkills: [{ skillId, requiredLevel, priorityWeight: 1.2 }],
    });
    setProfile(res.profile);
    setGapAnalysis(res.gapAnalysis);
    setRoadmap(res.roadmap);
    const gRes = await api.getGoals();
    setGoals(gRes.goals);
    if (res.diff?.summary) notify(res.diff.summary);
  }

  async function handleRemoveGoalSkill(skillId: number) {
    if (!profile) return;
    const res = await api.updateGoal(profile.id, {
      removeSkillIds: [skillId],
    });
    setProfile(res.profile);
    setGapAnalysis(res.gapAnalysis);
    setRoadmap(res.roadmap);
    const gRes = await api.getGoals();
    setGoals(gRes.goals);
    if (res.diff?.summary) notify(res.diff.summary);
  }

  async function handleUpsertProfileSkill(
    skillId: number,
    proficiency: number,
    yearsExperience: number,
  ) {
    if (!profile) return;
    const res = await api.updateProfileSkills(profile.id, {
      skills: [{ skillId, proficiency, yearsExperience }],
    });
    setProfile(res.profile);
    setGapAnalysis(res.gapAnalysis);
    setRoadmap(res.roadmap);
    notify('Profile updated and roadmap recalculated.');
  }

  async function handleRemoveProfileSkill(skillId: number) {
    if (!profile) return;
    const res = await api.updateProfileSkills(profile.id, {
      skills: [],
      removeSkillIds: [skillId],
    });
    setProfile(res.profile);
    setGapAnalysis(res.gapAnalysis);
    setRoadmap(res.roadmap);
    notify('Skill removed from profile and gaps recalculated.');
  }

  async function handleCreateCustomSkill(name: string, parentId: number | null) {
    const { skill } = await api.createCustomSkill({
      name,
      parentId,
      domainTag: 'custom',
      baseHours: 4,
      prerequisiteSkillIds: parentId ? [parentId] : [],
    });
    setAllSkills((prev) => [...prev, skill]);
    await handleUpsertProfileSkill(skill.id, 1, 0.5);
  }

  async function handleToggleSimulateFailure(next: boolean) {
    if (!profile) return;
    const res = await api.updateSettings(profile.id, next);
    setProfile(res.profile);
    notify(
      next
        ? 'Simulated AI Outage ON — deterministic Dart→Kotlin fallback engaged.'
        : 'Simulated AI Outage OFF.',
    );
  }

  async function handleResetDemo() {
    if (!profile) return;
    const res = await api.resetProfile(profile.id);
    setProfile(res.profile);
    setGoals(res.goals);
    setGapAnalysis(res.gapAnalysis);
    setRoadmap(res.roadmap);
    setArchitectResult(null);
    notify('Demo workspace reset to initial Dart → Kotlin state.');
  }

  async function handleArchitectGoal(projectBrief: string) {
    if (!profile) return;
    setArchitectLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.architectGoal(profile.id, projectBrief);
      setProfile(res.profile);
      setGoals(res.goals);
      setGapAnalysis(res.gapAnalysis);
      setRoadmap(res.roadmap);
      setArchitectResult(res.architectResult);
      if (res.diff?.summary) notify(res.diff.summary);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not generate AI project roadmap');
    } finally {
      setArchitectLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100/70">
        <div className="h-24 bg-slate-950" />
        <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
          <div className="h-44 animate-pulse rounded-2xl bg-slate-900/90" />
          <div className="h-24 animate-pulse rounded-2xl bg-white shadow-xs" />
          <div className="h-56 animate-pulse rounded-2xl bg-white shadow-xs" />
        </div>
      </div>
    );
  }

  if (!profile || !gapAnalysis || !roadmap) {
    return (
      <div className="mx-auto max-w-xl p-8">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-rose-900">
          <h1 className="text-lg font-bold">Could not load ProxyGap</h1>
          <p className="mt-1 text-sm">{errorMsg ?? 'Backend API unreachable.'}</p>
        </div>
      </div>
    );
  }

  const activeGoal = goals.find((g) => g.id === profile.activeGoalId) ?? goals[0];
  const aiOfflineMode = profile.simulateAiFailure || !(health?.aiConfigured ?? false);

  return (
    <div className="min-h-screen bg-slate-100/70 text-slate-900">
      <header className="bg-slate-950 text-white shadow-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-sky-500 text-white shadow-xs">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-extrabold tracking-tight text-white">ProxyGap</h1>
                <span className="rounded-full border border-sky-400/30 bg-sky-500/15 px-2.5 py-0.5 text-xs font-semibold text-sky-300">
                  Dart → Kotlin
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Built in TypeScript (Node.js) · Transfer-first adaptive learning
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1">
              <label htmlFor="active-goal-select" className="text-xs font-semibold text-slate-400">
                Goal:
              </label>
              <select
                id="active-goal-select"
                value={profile.activeGoalId}
                onChange={(e) => handleSwitchGoal(e.target.value)}
                className="bg-transparent text-xs font-semibold text-white"
              >
                {goals.map((g) => (
                  <option key={g.id} value={g.id} className="bg-slate-900 text-white">
                    {g.title}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => handleToggleSimulateFailure(!profile.simulateAiFailure)}
              aria-pressed={profile.simulateAiFailure}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                aiOfflineMode
                  ? 'border-amber-400/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                  : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
              }`}
            >
              {aiOfflineMode ? (
                <>
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  {profile.simulateAiFailure ? 'Simulated AI Outage' : 'Fallback Mentor Ready'}
                </>
              ) : (
                <>
                  <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                  Gemini Live ({health?.model})
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                setMentorTarget({
                  open: true,
                  skillId: roadmap.upNext?.skillId ?? 5001,
                  skillName: roadmap.upNext?.skillName ?? 'Kotlin Null Safety & Type System',
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-500"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              AI Mentor
            </button>

            <button
              type="button"
              onClick={handleResetDemo}
              title="Reset profile, goals, and roadmap back to starter Dart -> Kotlin demo state"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </button>
          </div>
        </div>

        <nav
          aria-label="Primary"
          className="border-t border-slate-800/80 bg-slate-900/70"
        >
          <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 sm:px-6">
            {(
              [
                ['roadmap', `Dashboard & Roadmap (${roadmap.totalActionableCount})`, MapIcon],
                ['gaps', `Gap Analysis (${gapAnalysis.totalRequiredSkills})`, Layers],
                ['profile', `Skill Profile (${profile.skills.length})`, User],
                ['extensions', 'Extensions Lab', Sparkles],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                aria-current={activeTab === id ? 'page' : undefined}
                className={`inline-flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  activeTab === id
                    ? 'border-sky-400 text-white'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {toastMsg && (
          <div
            role="status"
            aria-live="polite"
            className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-950"
          >
            <span>{toastMsg}</span>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => setToastMsg(null)}
              className="rounded p-0.5 text-emerald-700 hover:bg-emerald-100"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            {errorMsg}
          </div>
        )}

        {activeTab === 'roadmap' && (
          <DashboardRoadmapView
            gapAnalysis={gapAnalysis}
            roadmap={roadmap}
            busyStepId={busyStepId}
            architectResult={architectResult}
            architectLoading={architectLoading}
            onArchitectGoal={handleArchitectGoal}
            onCompleteStep={handleCompleteStep}
            onOpenMentor={(skillId, skillName) =>
              setMentorTarget({ open: true, skillId, skillName })
            }
          />
        )}

        {activeTab === 'gaps' && activeGoal && (
          <GapAnalysisView
            gapAnalysis={gapAnalysis}
            activeGoal={activeGoal}
            allSkills={allSkills}
            onAddSkillToGoal={handleAddGoalSkill}
            onRemoveSkillFromGoal={handleRemoveGoalSkill}
            onOpenMentor={(skillId, skillName) =>
              setMentorTarget({ open: true, skillId, skillName })
            }
          />
        )}

        {activeTab === 'profile' && (
          <SkillProfileView
            profile={profile}
            allSkills={allSkills}
            onUpsertSkill={handleUpsertProfileSkill}
            onRemoveSkill={handleRemoveProfileSkill}
            onCreateCustomSkill={handleCreateCustomSkill}
          />
        )}

        {activeTab === 'extensions' && (
          <ExtensionsView
            profileId={profile.id}
            allSkills={allSkills}
            edges={edges}
            bridges={bridges}
            roadmap={roadmap}
            onQuizCalibrated={loadAll}
            onOpenMentor={(skillId, skillName) =>
              setMentorTarget({ open: true, skillId, skillName })
            }
          />
        )}
      </main>

      <MentorDrawer
        open={mentorTarget.open}
        profileId={profile.id}
        skillId={mentorTarget.skillId}
        skillName={mentorTarget.skillName}
        simulateAiFailure={profile.simulateAiFailure}
        onToggleSimulateFailure={handleToggleSimulateFailure}
        onCompleteSkillStep={async (sid) => {
          const step = roadmap.steps.find((s) => s.skillId === sid);
          if (step && step.status !== 'completed') {
            await handleCompleteStep(step.id);
          }
          setMentorTarget((prev) => ({ ...prev, open: false }));
        }}
        onClose={() => setMentorTarget((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
export default App;
