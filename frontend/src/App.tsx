import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Compass, Cpu, Layers, Map as MapIcon, Sparkles, User } from 'lucide-react';
import type {
  DeveloperProfile,
  GapAnalysisResult,
  LearningGoal,
  PrerequisiteEdge,
  RoadmapResult,
  SkillNode,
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
  const [gapAnalysis, setGapAnalysis] = useState<GapAnalysisResult | null>(null);
  const [roadmap, setRoadmap] = useState<RoadmapResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busyStepId, setBusyStepId] = useState<string | null>(null);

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
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        Loading ProxyGap Dart → Kotlin workspace...
      </div>
    );
  }

  if (!profile || !gapAnalysis || !roadmap) {
    return (
      <div className="mx-auto max-w-xl p-8">
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-rose-900">
          <h1 className="text-lg font-bold">Could not load ProxyGap</h1>
          <p className="mt-1 text-sm">{errorMsg ?? 'Backend API unreachable.'}</p>
        </div>
      </div>
    );
  }

  const activeGoal = goals.find((g) => g.id === profile.activeGoalId) ?? goals[0];
  const aiOfflineMode = profile.simulateAiFailure || !(health?.aiConfigured ?? false);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-extrabold tracking-tight text-slate-900">ProxyGap</h1>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                  Dart → Kotlin
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Built in TypeScript (Node.js) · Transfer-first adaptive learning
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor="active-goal-select" className="text-xs font-semibold text-slate-600">
                Goal:
              </label>
              <select
                id="active-goal-select"
                value={profile.activeGoalId}
                onChange={(e) => handleSwitchGoal(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900"
              >
                {goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => handleToggleSimulateFailure(!profile.simulateAiFailure)}
              aria-pressed={profile.simulateAiFailure}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                aiOfflineMode
                  ? 'border-amber-300 bg-amber-50 text-amber-900'
                  : 'border-emerald-300 bg-emerald-50 text-emerald-800'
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
                  Gemini Live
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
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              AI Mentor
            </button>
          </div>
        </div>

        <nav aria-label="Primary" className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 sm:px-6">
          {(
            [
              ['roadmap', 'Dashboard & Roadmap', MapIcon],
              ['gaps', 'Gap Analysis', Layers],
              ['profile', 'Skill Profile', User],
              ['extensions', 'Extensions Lab', Sparkles],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              aria-current={activeTab === id ? 'page' : undefined}
              className={`inline-flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-semibold whitespace-nowrap ${
                activeTab === id
                  ? 'border-indigo-600 text-indigo-700'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {errorMsg && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            {errorMsg}
          </div>
        )}

        {activeTab === 'roadmap' && (
          <DashboardRoadmapView
            gapAnalysis={gapAnalysis}
            roadmap={roadmap}
            busyStepId={busyStepId}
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
            roadmap={roadmap}
            onQuizCalibrated={loadAll}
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
