import { and, asc, eq } from 'drizzle-orm';
import type {
  AdaptationDiff,
  DeveloperProfile,
  GapAnalysisResult,
  GoalSkill,
  LearningGoal,
  PrerequisiteEdge,
  RoadmapResult,
  RoadmapStep,
  SkillNode,
  SkillSource,
  TransferBridge,
  TransferType,
} from '@proxygap/shared';
import type { AppDb } from '../db/client.js';
import {
  goals,
  goalSkills,
  prerequisiteEdges,
  profiles,
  profileSkills,
  roadmapSteps,
  skills,
  transferBridges,
} from '../db/schema.js';
import { analyzeGaps, type ProfileSkillInput } from '../domain/gap-engine.js';
import { diffRoadmaps, generateRoadmapSteps } from '../domain/path-engine.js';

export function loadDomainCatalog(db: AppDb): {
  skillsList: SkillNode[];
  skillsById: Map<number, SkillNode>;
  edges: PrerequisiteEdge[];
  bridges: TransferBridge[];
} {
  const skillRows = db.select().from(skills).orderBy(asc(skills.id)).all();
  const skillsList: SkillNode[] = skillRows.map((row) => ({
    id: row.id,
    name: row.name,
    parentId: row.parentId,
    source: row.source as SkillSource,
    domainTag: row.domainTag,
    baseHours: row.baseHours,
  }));
  const skillsById = new Map<number, SkillNode>(skillsList.map((s) => [s.id, s]));

  const edgeRows = db.select().from(prerequisiteEdges).all();
  const edges: PrerequisiteEdge[] = edgeRows.map((e) => ({
    skillId: e.skillId,
    prerequisiteSkillId: e.prerequisiteSkillId,
  }));

  const bridgeRows = db.select().from(transferBridges).all();
  const bridges: TransferBridge[] = bridgeRows.map((b) => ({
    id: b.id,
    fromSkillId: b.fromSkillId,
    toSkillId: b.toSkillId,
    transferType: b.transferType as TransferType,
    credit: b.credit,
    bridgeSummary: b.bridgeSummary,
    dartSnippet: b.dartSnippet,
    kotlinSnippet: b.kotlinSnippet,
  }));

  return { skillsList, skillsById, edges, bridges };
}

export function getProfileRecord(db: AppDb, profileId: string): DeveloperProfile | null {
  const row = db.select().from(profiles).where(eq(profiles.id, profileId)).get();
  if (!row) return null;

  const pSkills = db
    .select({
      skillId: profileSkills.skillId,
      skillName: skills.name,
      parentId: skills.parentId,
      source: skills.source,
      proficiency: profileSkills.proficiency,
      yearsExperience: profileSkills.yearsExperience,
    })
    .from(profileSkills)
    .innerJoin(skills, eq(profileSkills.skillId, skills.id))
    .where(eq(profileSkills.profileId, profileId))
    .orderBy(asc(skills.name))
    .all();

  return {
    id: row.id,
    name: row.name,
    primaryStack: row.primaryStack,
    activeGoalId: row.activeGoalId,
    simulateAiFailure: Boolean(row.simulateAiFailure),
    skills: pSkills.map((s) => ({
      ...s,
      source: s.source as SkillSource,
    })),
  };
}

export function getGoalsWithSkills(db: AppDb): LearningGoal[] {
  const goalRows = db.select().from(goals).all();
  const gsRows = db
    .select({
      goalId: goalSkills.goalId,
      skillId: goalSkills.skillId,
      skillName: skills.name,
      parentId: skills.parentId,
      source: skills.source,
      requiredLevel: goalSkills.requiredLevel,
      priorityWeight: goalSkills.priorityWeight,
      isCustomAdded: goalSkills.isCustomAdded,
    })
    .from(goalSkills)
    .innerJoin(skills, eq(goalSkills.skillId, skills.id))
    .orderBy(asc(skills.id))
    .all();

  const byGoal = new Map<string, GoalSkill[]>();
  for (const row of gsRows) {
    const arr = byGoal.get(row.goalId) ?? [];
    arr.push({
      skillId: row.skillId,
      skillName: row.skillName,
      parentId: row.parentId,
      source: row.source as SkillSource,
      requiredLevel: row.requiredLevel,
      priorityWeight: row.priorityWeight,
      isCustomAdded: Boolean(row.isCustomAdded),
    });
    byGoal.set(row.goalId, arr);
  }

  return goalRows.map((g) => ({
    id: g.id,
    slug: g.slug,
    title: g.title,
    targetStack: g.targetStack,
    description: g.description,
    isPreset: Boolean(g.isPreset),
    skills: byGoal.get(g.id) ?? [],
  }));
}

export function getGoalById(db: AppDb, goalId: string): LearningGoal | null {
  return getGoalsWithSkills(db).find((g) => g.id === goalId) ?? null;
}

export function computeGapAnalysis(db: AppDb, profileId: string): GapAnalysisResult | null {
  const profile = getProfileRecord(db, profileId);
  if (!profile) return null;

  const goal = getGoalById(db, profile.activeGoalId);
  if (!goal) return null;

  const { skillsById, bridges } = loadDomainCatalog(db);
  const pSkillMap = new Map<number, ProfileSkillInput>(
    profile.skills.map((s) => [
      s.skillId,
      { skillId: s.skillId, proficiency: s.proficiency, yearsExperience: s.yearsExperience },
    ]),
  );

  return analyzeGaps({
    profileId: profile.id,
    goalId: goal.id,
    goalTitle: goal.title,
    targetStack: goal.targetStack,
    skillsById,
    profileSkills: pSkillMap,
    goalSkills: goal.skills,
    bridges,
  });
}

function hydrateStoredSteps(
  db: AppDb,
  profileId: string,
  goalId: string,
  skillsById: Map<number, SkillNode>,
  edges: PrerequisiteEdge[],
  bridges: TransferBridge[],
  profileSkills: Map<number, ProfileSkillInput>,
): RoadmapStep[] {
  const rows = db
    .select()
    .from(roadmapSteps)
    .where(and(eq(roadmapSteps.profileId, profileId), eq(roadmapSteps.goalId, goalId)))
    .orderBy(asc(roadmapSteps.orderIndex))
    .all();

  const activeSet = new Set(rows.map((r) => r.skillId));

  return rows.map((row) => {
    const skill = skillsById.get(row.skillId);
    const parentSkill = skill?.parentId ? skillsById.get(skill.parentId) : undefined;
    const prereqIds = edges
      .filter((e) => e.skillId === row.skillId && activeSet.has(e.prerequisiteSkillId))
      .map((e) => e.prerequisiteSkillId);
    const prereqNames = prereqIds
      .map((pid) => skillsById.get(pid)?.name)
      .filter((name): name is string => Boolean(name));

    let matchedFromSkillName: string | null = null;
    let bridgeSummary: string | null = null;
    let bestScore = 0;
    for (const b of bridges) {
      if (b.toSkillId !== row.skillId) continue;
      const prof = profileSkills.get(b.fromSkillId)?.proficiency ?? 0;
      if (prof < 2) continue;
      const score = b.credit * (prof / 4);
      if (score > bestScore) {
        bestScore = score;
        matchedFromSkillName = skillsById.get(b.fromSkillId)?.name ?? null;
        bridgeSummary = b.bridgeSummary;
      }
    }

    return {
      id: row.id,
      skillId: row.skillId,
      skillName: skill?.name ?? `Skill ${row.skillId}`,
      categoryName: parentSkill?.name ?? null,
      wave: row.wave,
      orderIndex: row.orderIndex,
      status: row.status as RoadmapStep['status'],
      classification: row.classification as RoadmapStep['classification'],
      rawGap: row.rawGap,
      transferCredit: row.transferCredit,
      effectiveGap: row.effectiveGap,
      estimatedHours: row.estimatedHours,
      hoursSaved: row.hoursSaved,
      prerequisiteSkillIds: prereqIds,
      prerequisiteNames: prereqNames,
      matchedFromSkillName,
      bridgeSummary,
      completedAt: row.completedAt,
    };
  });
}

export function recalculateAndPersistRoadmap(
  db: AppDb,
  profileId: string,
  reasonLabel: string,
  options: { preserveCompletedAcrossGoals?: boolean } = {},
): { roadmap: RoadmapResult; diff: AdaptationDiff } | null {
  const profileRow = db.select().from(profiles).where(eq(profiles.id, profileId)).get();
  if (!profileRow) return null;

  const profile = getProfileRecord(db, profileId);
  const goal = getGoalById(db, profileRow.activeGoalId);
  if (!profile || !goal) return null;

  const { skillsById, edges, bridges } = loadDomainCatalog(db);
  const pSkillMap = new Map<number, ProfileSkillInput>(
    profile.skills.map((s) => [
      s.skillId,
      { skillId: s.skillId, proficiency: s.proficiency, yearsExperience: s.yearsExperience },
    ]),
  );

  // Load previous steps (either for current goal or across all goals for this profile when switching goals)
  const prevRows = options.preserveCompletedAcrossGoals
    ? db
        .select()
        .from(roadmapSteps)
        .where(eq(roadmapSteps.profileId, profileId))
        .orderBy(asc(roadmapSteps.orderIndex))
        .all()
    : db
        .select()
        .from(roadmapSteps)
        .where(and(eq(roadmapSteps.profileId, profileId), eq(roadmapSteps.goalId, goal.id)))
        .orderBy(asc(roadmapSteps.orderIndex))
        .all();

  const previousStepsForCurrentOrAll: RoadmapStep[] = [];
  const seenSkill = new Set<number>();
  for (const r of prevRows) {
    // When switching goals, prioritize completed status if a skill was completed in another goal
    if (seenSkill.has(r.skillId) && r.status !== 'completed') continue;
    const skill = skillsById.get(r.skillId);
    const parentSkill = skill?.parentId ? skillsById.get(skill.parentId) : undefined;
    const step: RoadmapStep = {
      id: r.id,
      skillId: r.skillId,
      skillName: skill?.name ?? `Skill ${r.skillId}`,
      categoryName: parentSkill?.name ?? null,
      wave: r.wave,
      orderIndex: r.orderIndex,
      status: r.status as RoadmapStep['status'],
      classification: r.classification as RoadmapStep['classification'],
      rawGap: r.rawGap,
      transferCredit: r.transferCredit,
      effectiveGap: r.effectiveGap,
      estimatedHours: r.estimatedHours,
      hoursSaved: r.hoursSaved,
      prerequisiteSkillIds: [],
      prerequisiteNames: [],
      matchedFromSkillName: null,
      bridgeSummary: null,
      completedAt: r.completedAt,
    };
    const existingIdx = previousStepsForCurrentOrAll.findIndex((x) => x.skillId === r.skillId);
    if (existingIdx >= 0) {
      if (step.status === 'completed') previousStepsForCurrentOrAll[existingIdx] = step;
    } else {
      previousStepsForCurrentOrAll.push(step);
      seenSkill.add(r.skillId);
    }
  }

  const gapAnalysis = analyzeGaps({
    profileId: profile.id,
    goalId: goal.id,
    goalTitle: goal.title,
    targetStack: goal.targetStack,
    skillsById,
    profileSkills: pSkillMap,
    goalSkills: goal.skills,
    bridges,
  });

  const nextSteps = generateRoadmapSteps({
    profileId: profile.id,
    goalId: goal.id,
    gapAnalysis,
    goalSkills: goal.skills,
    prerequisiteEdges: edges,
    skillsById,
    previousSteps: previousStepsForCurrentOrAll,
  });

  const diff = diffRoadmaps(previousStepsForCurrentOrAll, nextSteps, reasonLabel);

  // Persist atomically for this (profileId, goalId)
  db.delete(roadmapSteps)
    .where(and(eq(roadmapSteps.profileId, profileId), eq(roadmapSteps.goalId, goal.id)))
    .run();

  for (const step of nextSteps) {
    db.insert(roadmapSteps)
      .values({
        id: step.id,
        profileId,
        goalId: goal.id,
        skillId: step.skillId,
        wave: step.wave,
        orderIndex: step.orderIndex,
        status: step.status,
        classification: step.classification,
        rawGap: step.rawGap,
        transferCredit: step.transferCredit,
        effectiveGap: step.effectiveGap,
        estimatedHours: step.estimatedHours,
        hoursSaved: step.hoursSaved,
        completedAt: step.completedAt,
      })
      .run();
  }

  db.update(profiles)
    .set({
      lastAdaptationDiffJson: JSON.stringify(diff),
      updatedAt: new Date().toISOString(),
    })
    .where(eq(profiles.id, profileId))
    .run();

  const completedCount = nextSteps.filter((s) => s.status === 'completed').length;
  const upNext =
    nextSteps.find((s) => s.status === 'in_progress') ??
    nextSteps.find((s) => s.status === 'ready') ??
    null;

  // Compute readiness incorporating completed roadmap steps
  const totalWeight = gapAnalysis.items.reduce((acc, i) => acc + i.requiredLevel, 0);
  const completedSkillSet = new Set(
    nextSteps.filter((s) => s.status === 'completed').map((s) => s.skillId),
  );
  const coveredWeight = gapAnalysis.items.reduce((acc, i) => {
    if (completedSkillSet.has(i.skillId)) return acc + i.requiredLevel;
    return acc + Math.max(0, i.requiredLevel - i.effectiveGap);
  }, 0);
  const readinessPercent =
    totalWeight === 0 ? 100 : Math.round((coveredWeight / totalWeight) * 100);

  return {
    roadmap: {
      profileId,
      goalId: goal.id,
      goalTitle: goal.title,
      targetStack: goal.targetStack,
      readinessPercent,
      completedCount,
      totalActionableCount: nextSteps.length,
      upNext,
      steps: nextSteps,
      lastAdaptationDiff: diff,
    },
    diff,
  };
}

export function getRoadmap(db: AppDb, profileId: string): RoadmapResult | null {
  const profileRow = db.select().from(profiles).where(eq(profiles.id, profileId)).get();
  if (!profileRow) return null;

  const profile = getProfileRecord(db, profileId);
  const goal = getGoalById(db, profileRow.activeGoalId);
  if (!profile || !goal) return null;

  const { skillsById, edges, bridges } = loadDomainCatalog(db);
  const pSkillMap = new Map<number, ProfileSkillInput>(
    profile.skills.map((s) => [
      s.skillId,
      { skillId: s.skillId, proficiency: s.proficiency, yearsExperience: s.yearsExperience },
    ]),
  );

  let steps = hydrateStoredSteps(
    db,
    profileId,
    goal.id,
    skillsById,
    edges,
    bridges,
    pSkillMap,
  );

  if (steps.length === 0) {
    const rec = recalculateAndPersistRoadmap(db, profileId, 'Initial roadmap generation');
    if (rec) return rec.roadmap;
  }

  const gapAnalysis = computeGapAnalysis(db, profileId);
  const totalWeight = gapAnalysis?.items.reduce((acc, i) => acc + i.requiredLevel, 0) ?? 0;
  const completedSet = new Set(steps.filter((s) => s.status === 'completed').map((s) => s.skillId));
  const coveredWeight =
    gapAnalysis?.items.reduce((acc, i) => {
      if (completedSet.has(i.skillId)) return acc + i.requiredLevel;
      return acc + Math.max(0, i.requiredLevel - i.effectiveGap);
    }, 0) ?? 0;

  const readinessPercent =
    totalWeight === 0 ? 100 : Math.round((coveredWeight / totalWeight) * 100);

  let lastAdaptationDiff: AdaptationDiff | null = null;
  if (profileRow.lastAdaptationDiffJson) {
    try {
      lastAdaptationDiff = JSON.parse(profileRow.lastAdaptationDiffJson) as AdaptationDiff;
    } catch {
      lastAdaptationDiff = null;
    }
  }

  return {
    profileId,
    goalId: goal.id,
    goalTitle: goal.title,
    targetStack: goal.targetStack,
    readinessPercent,
    completedCount: steps.filter((s) => s.status === 'completed').length,
    totalActionableCount: steps.length,
    upNext:
      steps.find((s) => s.status === 'in_progress') ??
      steps.find((s) => s.status === 'ready') ??
      null,
    steps,
    lastAdaptationDiff,
  };
}
