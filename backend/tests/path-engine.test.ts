import { describe, expect, it } from 'vitest';
import type { GoalSkill, PrerequisiteEdge, SkillNode } from '@proxygap/shared';
import { analyzeGaps } from '../src/domain/gap-engine.js';
import { diffRoadmaps, generateRoadmapSteps } from '../src/domain/path-engine.js';

const skillsList: SkillNode[] = [
  { id: 110, name: 'Android', parentId: null, source: 'taxonomy', domainTag: 'mobile', baseHours: 6 },
  { id: 124, name: 'Kotlin', parentId: 110, source: 'taxonomy', domainTag: 'language', baseHours: 4 },
  {
    id: 5001,
    name: 'Kotlin Null Safety & Type System',
    parentId: 124,
    source: 'granular',
    domainTag: 'kotlin-core',
    baseHours: 4,
  },
  {
    id: 5006,
    name: 'Ktor HTTP Services',
    parentId: 124,
    source: 'granular',
    domainTag: 'backend',
    baseHours: 5,
  },
];
const skillsById = new Map(skillsList.map((s) => [s.id, s]));

// Notice Android(110) is parent_id of Kotlin(124) in skills.json,
// yet real prerequisite requires Kotlin(124) BEFORE Android(110)!
const edges: PrerequisiteEdge[] = [
  { skillId: 124, prerequisiteSkillId: 5001 },
  { skillId: 110, prerequisiteSkillId: 124 },
  { skillId: 5006, prerequisiteSkillId: 124 },
];

describe('path-engine', () => {
  it('orders Kotlin prerequisites before Android regardless of skills.json parent_id', () => {
    const goalSkills: GoalSkill[] = [
      {
        skillId: 110,
        skillName: 'Android',
        parentId: null,
        source: 'taxonomy',
        requiredLevel: 3,
        priorityWeight: 1,
        isCustomAdded: false,
      },
      {
        skillId: 124,
        skillName: 'Kotlin',
        parentId: 110,
        source: 'taxonomy',
        requiredLevel: 3,
        priorityWeight: 1,
        isCustomAdded: false,
      },
      {
        skillId: 5001,
        skillName: 'Kotlin Null Safety & Type System',
        parentId: 124,
        source: 'granular',
        requiredLevel: 3,
        priorityWeight: 1,
        isCustomAdded: false,
      },
    ];

    const gap = analyzeGaps({
      profileId: 'p1',
      goalId: 'g-android',
      goalTitle: 'Android',
      targetStack: 'Kotlin',
      skillsById,
      profileSkills: new Map(),
      goalSkills,
      bridges: [],
    });

    const steps = generateRoadmapSteps({
      profileId: 'p1',
      goalId: 'g-android',
      gapAnalysis: gap,
      goalSkills,
      prerequisiteEdges: edges,
      skillsById,
      previousSteps: [],
    });

    const nullSafety = steps.find((s) => s.skillId === 5001)!;
    const kotlin = steps.find((s) => s.skillId === 124)!;
    const android = steps.find((s) => s.skillId === 110)!;

    expect(nullSafety.wave).toBe(1);
    expect(nullSafety.status).toBe('ready');
    expect(kotlin.wave).toBe(2);
    expect(kotlin.status).toBe('locked');
    expect(android.wave).toBe(3);
    expect(android.status).toBe('locked');
  });

  it('preserves completed steps and computes AdaptationDiff when switching goals', () => {
    const backendGoalSkills: GoalSkill[] = [
      {
        skillId: 5001,
        skillName: 'Kotlin Null Safety & Type System',
        parentId: 124,
        source: 'granular',
        requiredLevel: 3,
        priorityWeight: 1,
        isCustomAdded: false,
      },
      {
        skillId: 124,
        skillName: 'Kotlin',
        parentId: 110,
        source: 'taxonomy',
        requiredLevel: 3,
        priorityWeight: 1,
        isCustomAdded: false,
      },
      {
        skillId: 5006,
        skillName: 'Ktor HTTP Services',
        parentId: 124,
        source: 'granular',
        requiredLevel: 2,
        priorityWeight: 1,
        isCustomAdded: false,
      },
    ];

    const initialGap = analyzeGaps({
      profileId: 'p1',
      goalId: 'g-backend',
      goalTitle: 'Backend',
      targetStack: 'Kotlin',
      skillsById,
      profileSkills: new Map(),
      goalSkills: backendGoalSkills,
      bridges: [],
    });

    const initialSteps = generateRoadmapSteps({
      profileId: 'p1',
      goalId: 'g-backend',
      gapAnalysis: initialGap,
      goalSkills: backendGoalSkills,
      prerequisiteEdges: edges,
      skillsById,
      previousSteps: [],
    });

    // Mark 5001 completed
    const afterCompletion = initialSteps.map((s) =>
      s.skillId === 5001 ? { ...s, status: 'completed' as const, completedAt: '2026-12-04T00:00:00Z' } : s,
    );

    // Switch goal to Android (drops 5006 Ktor, adds 110 Android)
    const androidGoalSkills: GoalSkill[] = [
      backendGoalSkills[0],
      backendGoalSkills[1],
      {
        skillId: 110,
        skillName: 'Android',
        parentId: null,
        source: 'taxonomy',
        requiredLevel: 3,
        priorityWeight: 1,
        isCustomAdded: false,
      },
    ];

    const nextGap = analyzeGaps({
      profileId: 'p1',
      goalId: 'g-android',
      goalTitle: 'Android',
      targetStack: 'Kotlin',
      skillsById,
      profileSkills: new Map([[5001, { skillId: 5001, proficiency: 3, yearsExperience: 0 }]]),
      goalSkills: androidGoalSkills,
      bridges: [],
    });

    const nextSteps = generateRoadmapSteps({
      profileId: 'p1',
      goalId: 'g-android',
      gapAnalysis: nextGap,
      goalSkills: androidGoalSkills,
      prerequisiteEdges: edges,
      skillsById,
      previousSteps: afterCompletion,
    });

    const diff = diffRoadmaps(afterCompletion, nextSteps, 'Goal switched to Android');

    expect(diff.preservedCompleted).toContain('Kotlin Null Safety & Type System');
    expect(diff.added).toContain('Android');
    expect(diff.removed).toContain('Ktor HTTP Services');
    expect(nextSteps.find((s) => s.skillId === 124)?.status).toBe('ready');
  });

  it('handles cyclic custom prerequisite edges safely without infinite loops', () => {
    const goalSkills: GoalSkill[] = [
      {
        skillId: 124,
        skillName: 'Kotlin',
        parentId: 110,
        source: 'taxonomy',
        requiredLevel: 2,
        priorityWeight: 1,
        isCustomAdded: false,
      },
      {
        skillId: 5001,
        skillName: 'Kotlin Null Safety & Type System',
        parentId: 124,
        source: 'granular',
        requiredLevel: 2,
        priorityWeight: 1,
        isCustomAdded: false,
      },
    ];
    const cyclicEdges: PrerequisiteEdge[] = [
      { skillId: 124, prerequisiteSkillId: 5001 },
      { skillId: 5001, prerequisiteSkillId: 124 },
    ];
    const gap = analyzeGaps({
      profileId: 'p1',
      goalId: 'g',
      goalTitle: 'G',
      targetStack: 'Kotlin',
      skillsById,
      profileSkills: new Map(),
      goalSkills,
      bridges: [],
    });
    const steps = generateRoadmapSteps({
      profileId: 'p1',
      goalId: 'g',
      gapAnalysis: gap,
      goalSkills,
      prerequisiteEdges: cyclicEdges,
      skillsById,
      previousSteps: [],
    });
    expect(steps).toHaveLength(2);
  });
});
