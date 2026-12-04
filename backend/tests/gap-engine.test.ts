import { describe, expect, it } from 'vitest';
import type { GoalSkill, SkillNode, TransferBridge } from '@proxygap/shared';
import { analyzeGaps } from '../src/domain/gap-engine.js';

const skillsList: SkillNode[] = [
  { id: 186, name: 'Dart', parentId: null, source: 'taxonomy', domainTag: 'language', baseHours: 4 },
  { id: 233, name: 'Git', parentId: null, source: 'taxonomy', domainTag: 'engineering', baseHours: 4 },
  { id: 124, name: 'Kotlin', parentId: 110, source: 'taxonomy', domainTag: 'language', baseHours: 4 },
  { id: 110, name: 'Android', parentId: null, source: 'taxonomy', domainTag: 'mobile', baseHours: 4 },
  {
    id: 5001,
    name: 'Kotlin Null Safety & Type System',
    parentId: 124,
    source: 'granular',
    domainTag: 'kotlin-core',
    baseHours: 4,
  },
  {
    id: 5005,
    name: 'Gradle & JVM Tooling',
    parentId: 124,
    source: 'granular',
    domainTag: 'tooling',
    baseHours: 4,
  },
];

const skillsById = new Map(skillsList.map((s) => [s.id, s]));

const bridges: TransferBridge[] = [
  {
    id: 1,
    fromSkillId: 186,
    toSkillId: 5001,
    transferType: 'direct_transfer',
    credit: 0.6,
    bridgeSummary: 'Null safety transfers directly.',
    dartSnippet: 'String? x',
    kotlinSnippet: 'val x: String?',
  },
];

const goalSkills: GoalSkill[] = [
  {
    skillId: 233,
    skillName: 'Git',
    parentId: null,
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
    requiredLevel: 3,
    priorityWeight: 1.5,
    isCustomAdded: false,
  },
  {
    skillId: 5005,
    skillName: 'Gradle & JVM Tooling',
    parentId: 124,
    source: 'granular',
    requiredLevel: 2,
    priorityWeight: 1,
    isCustomAdded: false,
  },
];

describe('gap-engine', () => {
  it('applies Dart transfer credit without ever auto-mastering Kotlin skills', () => {
    const result = analyzeGaps({
      profileId: 'p1',
      goalId: 'g1',
      goalTitle: 'Kotlin Dev',
      targetStack: 'Kotlin',
      skillsById,
      profileSkills: new Map([
        [186, { skillId: 186, proficiency: 4, yearsExperience: 4 }],
        [233, { skillId: 233, proficiency: 3, yearsExperience: 3 }],
      ]),
      goalSkills,
      bridges,
    });

    const git = result.items.find((i) => i.skillId === 233)!;
    expect(git.classification).toBe('covered');
    expect(git.effectiveGap).toBe(0);
    expect(git.estimatedHours).toBe(0);

    const nullSafety = result.items.find((i) => i.skillId === 5001)!;
    expect(nullSafety.classification).toBe('direct_transfer');
    expect(nullSafety.transferCredit).toBeGreaterThan(0);
    expect(nullSafety.effectiveGap).toBeGreaterThanOrEqual(0.5); // never auto-mastered!
    expect(nullSafety.hoursSaved).toBeGreaterThan(0);
    expect(nullSafety.matchedFromSkillName).toBe('Dart');

    const gradle = result.items.find((i) => i.skillId === 5005)!;
    expect(gradle.classification).toBe('net_new');
    expect(gradle.transferCredit).toBe(0);
    expect(gradle.effectiveGap).toBe(2);
  });
});
