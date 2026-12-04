import type {
  AdaptationDiff,
  GapAnalysisResult,
  GapItem,
  GoalSkill,
  PrerequisiteEdge,
  RoadmapStep,
  SkillNode,
  StepStatus,
} from '@proxygap/shared';

export interface PathEngineInput {
  profileId: string;
  goalId: string;
  gapAnalysis: GapAnalysisResult;
  goalSkills: GoalSkill[];
  prerequisiteEdges: PrerequisiteEdge[];
  skillsById: Map<number, SkillNode>;
  previousSteps: RoadmapStep[];
}

export function generateRoadmapSteps(input: PathEngineInput): RoadmapStep[] {
  const { profileId, goalId, gapAnalysis, goalSkills, prerequisiteEdges, skillsById, previousSteps } =
    input;

  const prevBySkillId = new Map<number, RoadmapStep>(previousSteps.map((s) => [s.skillId, s]));
  const weightBySkillId = new Map<number, number>(
    goalSkills.map((g) => [g.skillId, g.priorityWeight]),
  );

  // Include all steps that have a gap OR were previously completed on the roadmap.
  const activeItems: GapItem[] = gapAnalysis.items.filter(
    (item) => item.rawGap > 0 || prevBySkillId.get(item.skillId)?.status === 'completed',
  );

  if (activeItems.length === 0) return [];

  const activeSet = new Set(activeItems.map((i) => i.skillId));
  const prereqsForNode = new Map<number, number[]>();
  const dependentsForNode = new Map<number, number[]>();

  for (const id of activeSet) {
    prereqsForNode.set(id, []);
    dependentsForNode.set(id, []);
  }

  for (const edge of prerequisiteEdges) {
    if (activeSet.has(edge.skillId) && activeSet.has(edge.prerequisiteSkillId)) {
      prereqsForNode.get(edge.skillId)!.push(edge.prerequisiteSkillId);
      dependentsForNode.get(edge.prerequisiteSkillId)!.push(edge.skillId);
    }
  }

  // Kahn's algorithm with explicit wave tracking + cycle guard.
  const inDegree = new Map<number, number>();
  for (const id of activeSet) {
    inDegree.set(id, prereqsForNode.get(id)!.length);
  }

  const waveBySkill = new Map<number, number>();
  const itemBySkill = new Map<number, GapItem>(activeItems.map((i) => [i.skillId, i]));
  const remaining = new Set(activeSet);
  let currentWave = 1;

  while (remaining.size > 0) {
    let readyBatch = Array.from(remaining).filter((id) => (inDegree.get(id) ?? 0) === 0);

    // Cycle-breaking fallback if custom user edges introduced a cycle
    if (readyBatch.length === 0) {
      let minDeg = Infinity;
      let fallbackId = -1;
      for (const id of remaining) {
        const deg = inDegree.get(id) ?? 0;
        if (deg < minDeg) {
          minDeg = deg;
          fallbackId = id;
        }
      }
      readyBatch = [fallbackId];
    }

    for (const id of readyBatch) {
      waveBySkill.set(id, currentWave);
      remaining.delete(id);
    }

    for (const id of readyBatch) {
      for (const dep of dependentsForNode.get(id) ?? []) {
        if (remaining.has(dep)) {
          inDegree.set(dep, Math.max(0, (inDegree.get(dep) ?? 0) - 1));
        }
      }
    }

    currentWave += 1;
  }

  // Deterministic ordering inside each wave:
  // 1. Wave ASC
  // 2. Downstream unlock count DESC
  // 3. Transfer credit DESC (quick wins early)
  // 4. Effective gap * goal priority weight DESC
  // 5. Skill name ASC
  const sortedIds = Array.from(activeSet).sort((a, b) => {
    const waveDiff = (waveBySkill.get(a) ?? 1) - (waveBySkill.get(b) ?? 1);
    if (waveDiff !== 0) return waveDiff;

    const unlockDiff =
      (dependentsForNode.get(b)?.length ?? 0) - (dependentsForNode.get(a)?.length ?? 0);
    if (unlockDiff !== 0) return unlockDiff;

    const itemA = itemBySkill.get(a)!;
    const itemB = itemBySkill.get(b)!;
    const creditDiff = itemB.transferCredit - itemA.transferCredit;
    if (Math.abs(creditDiff) > 0.001) return creditDiff;

    const scoreA = itemA.effectiveGap * (weightBySkillId.get(a) ?? 1);
    const scoreB = itemB.effectiveGap * (weightBySkillId.get(b) ?? 1);
    const scoreDiff = scoreB - scoreA;
    if (Math.abs(scoreDiff) > 0.001) return scoreDiff;

    return itemA.skillName.localeCompare(itemB.skillName);
  });

  // Determine completion & ready/locked statuses.
  const completedSkillIds = new Set<number>();
  for (const id of sortedIds) {
    if (prevBySkillId.get(id)?.status === 'completed') {
      completedSkillIds.add(id);
    }
  }

  return sortedIds.map((skillId, orderIndex) => {
    const item = itemBySkill.get(skillId)!;
    const prev = prevBySkillId.get(skillId);
    const prereqIds = prereqsForNode.get(skillId) ?? [];
    const prereqNames = prereqIds
      .map((pid) => skillsById.get(pid)?.name)
      .filter((name): name is string => Boolean(name));

    let status: StepStatus;
    if (prev?.status === 'completed') {
      status = 'completed';
    } else if (prereqIds.every((pid) => completedSkillIds.has(pid))) {
      status = prev?.status === 'in_progress' ? 'in_progress' : 'ready';
    } else {
      status = 'locked';
    }

    return {
      id: `${profileId}:${goalId}:${skillId}`,
      skillId,
      skillName: item.skillName,
      categoryName: item.categoryName,
      wave: waveBySkill.get(skillId) ?? 1,
      orderIndex,
      status,
      classification: item.classification,
      rawGap: item.rawGap,
      transferCredit: item.transferCredit,
      effectiveGap: status === 'completed' ? 0 : item.effectiveGap,
      estimatedHours: status === 'completed' ? 0 : item.estimatedHours,
      hoursSaved: item.hoursSaved,
      prerequisiteSkillIds: prereqIds,
      prerequisiteNames: prereqNames,
      matchedFromSkillName: item.matchedFromSkillName,
      bridgeSummary: item.bridgeSummary,
      completedAt: status === 'completed' ? (prev?.completedAt ?? new Date().toISOString()) : null,
    };
  });
}

export function diffRoadmaps(
  previousSteps: RoadmapStep[],
  nextSteps: RoadmapStep[],
  reasonLabel: string,
): AdaptationDiff {
  const prevMap = new Map<number, RoadmapStep>(previousSteps.map((s) => [s.skillId, s]));
  const nextMap = new Map<number, RoadmapStep>(nextSteps.map((s) => [s.skillId, s]));

  const preservedCompleted: string[] = [];
  const added: string[] = [];
  const removed: string[] = [];
  const unlocked: string[] = [];
  const reordered: string[] = [];

  for (const step of nextSteps) {
    const prev = prevMap.get(step.skillId);
    if (!prev) {
      added.push(step.skillName);
      continue;
    }
    if (step.status === 'completed' && prev.status === 'completed') {
      preservedCompleted.push(step.skillName);
    }
    if (prev.status === 'locked' && step.status === 'ready') {
      unlocked.push(step.skillName);
    }
    if (prev.wave !== step.wave) {
      reordered.push(step.skillName);
    }
  }

  for (const prev of previousSteps) {
    if (!nextMap.has(prev.skillId)) {
      removed.push(prev.skillName);
    }
  }

  const parts: string[] = [];
  if (preservedCompleted.length > 0) {
    parts.push(`preserved ${preservedCompleted.length} completed`);
  }
  if (added.length > 0) {
    parts.push(`added ${added.join(', ')}`);
  }
  if (removed.length > 0) {
    parts.push(`removed ${removed.join(', ')}`);
  }
  if (unlocked.length > 0) {
    parts.push(`unlocked ${unlocked.join(', ')}`);
  }
  if (reordered.length > 0 && added.length === 0 && removed.length === 0) {
    parts.push(`reordered ${reordered.length} step(s)`);
  }

  const summary =
    parts.length > 0
      ? `${reasonLabel}: ${parts.join('; ')}.`
      : `${reasonLabel}: roadmap verified with no structural changes.`;

  return {
    preservedCompleted,
    added,
    removed,
    unlocked,
    reordered,
    summary,
    timestamp: new Date().toISOString(),
  };
}
