import type {
  GapAnalysisResult,
  GapClassification,
  GapItem,
  GoalSkill,
  SkillNode,
  TransferBridge,
} from '@proxygap/shared';

export interface ProfileSkillInput {
  skillId: number;
  proficiency: number;
  yearsExperience: number;
}

export interface GapEngineInput {
  profileId: string;
  goalId: string;
  goalTitle: string;
  targetStack: string;
  skillsById: Map<number, SkillNode>;
  profileSkills: Map<number, ProfileSkillInput>;
  goalSkills: GoalSkill[];
  bridges: TransferBridge[];
}

function roundHalf(value: number): number {
  return Math.round(value * 2) / 2;
}

export function analyzeGaps(input: GapEngineInput): GapAnalysisResult {
  const {
    profileId,
    goalId,
    goalTitle,
    targetStack,
    skillsById,
    profileSkills,
    goalSkills,
    bridges,
  } = input;

  const items: GapItem[] = goalSkills.map((gs) => {
    const skill = skillsById.get(gs.skillId);
    const parentSkill = skill?.parentId ? skillsById.get(skill.parentId) : undefined;
    const currentLevel = profileSkills.get(gs.skillId)?.proficiency ?? 0;
    const requiredLevel = gs.requiredLevel;
    const rawGap = Math.max(0, requiredLevel - currentLevel);

    if (rawGap === 0) {
      return {
        skillId: gs.skillId,
        skillName: gs.skillName,
        categoryName: parentSkill?.name ?? null,
        source: gs.source,
        isCustomAdded: gs.isCustomAdded,
        currentLevel,
        requiredLevel,
        rawGap: 0,
        transferCredit: 0,
        effectiveGap: 0,
        classification: 'covered',
        estimatedHours: 0,
        hoursSaved: 0,
        matchedFromSkillName: null,
        bridgeSummary: null,
        dartSnippet: null,
        kotlinSnippet: null,
      };
    }

    let bestBridge: TransferBridge | null = null;
    let bestScaledCredit = 0;

    for (const bridge of bridges) {
      if (bridge.toSkillId !== gs.skillId) continue;
      const sourceProf = profileSkills.get(bridge.fromSkillId)?.proficiency ?? 0;
      if (sourceProf < 2) continue;

      const scaled = bridge.credit * (sourceProf / 4);
      if (scaled > bestScaledCredit) {
        bestScaledCredit = scaled;
        bestBridge = bridge;
      }
    }

    // Transfer safety invariant: Dart proficiency can reduce gap & hours,
    // never auto-mark an unmastered target skill as fully completed.
    const maxAllowedCredit = Math.max(0, Math.min(rawGap - 0.5, requiredLevel * 0.65));
    const transferCredit = Number(Math.min(bestScaledCredit, maxAllowedCredit).toFixed(2));
    const effectiveGap = Number(Math.max(0.5, rawGap - transferCredit).toFixed(2));

    let classification: GapClassification = 'net_new';
    if (bestBridge && transferCredit > 0) {
      classification = bestBridge.transferType;
    }

    const baseHours = skill?.baseHours ?? 4;
    const rawHours = Math.max(0.5, roundHalf(baseHours * (rawGap / requiredLevel)));
    const estimatedHours = Math.max(0.5, roundHalf(baseHours * (effectiveGap / requiredLevel)));
    const hoursSaved = Number(Math.max(0, rawHours - estimatedHours).toFixed(1));
    const matchedFromSkillName = bestBridge
      ? (skillsById.get(bestBridge.fromSkillId)?.name ?? null)
      : null;

    return {
      skillId: gs.skillId,
      skillName: gs.skillName,
      categoryName: parentSkill?.name ?? null,
      source: gs.source,
      isCustomAdded: gs.isCustomAdded,
      currentLevel,
      requiredLevel,
      rawGap,
      transferCredit,
      effectiveGap,
      classification,
      estimatedHours,
      hoursSaved,
      matchedFromSkillName,
      bridgeSummary: bestBridge?.bridgeSummary ?? null,
      dartSnippet: bestBridge?.dartSnippet ?? null,
      kotlinSnippet: bestBridge?.kotlinSnippet ?? null,
    };
  });

  const totalRequiredWeight = items.reduce((acc, item) => acc + item.requiredLevel, 0);
  const coveredWeight = items.reduce(
    (acc, item) => acc + Math.max(0, item.requiredLevel - item.effectiveGap),
    0,
  );
  const readinessPercent =
    totalRequiredWeight === 0 ? 100 : Math.round((coveredWeight / totalRequiredWeight) * 100);

  return {
    profileId,
    goalId,
    goalTitle,
    targetStack,
    readinessPercent,
    totalRequiredSkills: items.length,
    coveredCount: items.filter((i) => i.classification === 'covered').length,
    transferableCount: items.filter(
      (i) => i.classification === 'direct_transfer' || i.classification === 'adaptable',
    ).length,
    netNewCount: items.filter((i) => i.classification === 'net_new').length,
    totalEstimatedHours: Number(
      items.reduce((acc, item) => acc + item.estimatedHours, 0).toFixed(1),
    ),
    totalHoursSaved: Number(items.reduce((acc, item) => acc + item.hoursSaved, 0).toFixed(1)),
    items,
  };
}
