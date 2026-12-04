import { describe, expect, it } from 'vitest';
import { GapAnalysisResultSchema, UpdateProfileSkillsBodySchema } from '../src/index.js';

describe('@proxygap/shared schemas', () => {
  it('validates proficiency bounds 0..4', () => {
    expect(
      UpdateProfileSkillsBodySchema.safeParse({
        skills: [{ skillId: 186, proficiency: 4, yearsExperience: 3 }],
      }).success,
    ).toBe(true);

    expect(
      UpdateProfileSkillsBodySchema.safeParse({
        skills: [{ skillId: 186, proficiency: 5, yearsExperience: 3 }],
      }).success,
    ).toBe(false);
  });

  it('validates GapAnalysisResult shape', () => {
    const parsed = GapAnalysisResultSchema.safeParse({
      profileId: 'demo-dart-dev',
      goalId: 'goal-kotlin-dev',
      goalTitle: 'Kotlin Developer',
      targetStack: 'Kotlin',
      readinessPercent: 50,
      totalRequiredSkills: 2,
      coveredCount: 1,
      transferableCount: 1,
      netNewCount: 0,
      totalEstimatedHours: 3,
      totalHoursSaved: 2,
      items: [],
    });
    expect(parsed.success).toBe(true);
  });
});
