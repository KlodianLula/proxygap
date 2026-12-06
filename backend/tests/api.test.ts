import { afterEach, describe, expect, it } from 'vitest';
import { buildApp, type AppContext } from '../src/app.js';
import { DEMO_PROFILE_ID, GOAL_KOTLIN_ANDROID_ID } from '../src/db/seed.js';

describe('ProxyGap Core API routes', () => {
  let ctx: AppContext | null = null;

  afterEach(async () => {
    if (ctx) {
      await ctx.app.close();
      ctx = null;
    }
  });

  it('serves health and full skills.json + granular catalog, and creates custom skills', async () => {
    ctx = await buildApp({ databasePath: ':memory:' });

    const healthRes = await ctx.app.inject({ method: 'GET', url: '/api/v1/health' });
    expect(healthRes.statusCode).toBe(200);
    const health = healthRes.json();
    expect(health.ok).toBe(true);
    expect(health.stack).toBe('TypeScript (Node.js)');

    const skillsRes = await ctx.app.inject({ method: 'GET', url: '/api/v1/skills' });
    expect(skillsRes.statusCode).toBe(200);
    const { skills } = skillsRes.json();
    expect(skills.length).toBe(107);

    const createRes = await ctx.app.inject({
      method: 'POST',
      url: '/api/v1/skills',
      payload: {
        name: 'Kotlin Multiplatform',
        parentId: 124,
        domainTag: 'mobile',
        baseHours: 5,
        prerequisiteSkillIds: [124],
      },
    });
    expect(createRes.statusCode).toBe(201);
    expect(createRes.json().skill.id).toBeGreaterThanOrEqual(10000);
  });

  it('completes a roadmap step, unlocks downstream skills, and adapts when adding/removing skills or switching goals', async () => {
    ctx = await buildApp({ databasePath: ':memory:' });

    const initialRoadmapRes = await ctx.app.inject({
      method: 'GET',
      url: `/api/v1/profiles/${DEMO_PROFILE_ID}/roadmap`,
    });
    expect(initialRoadmapRes.statusCode).toBe(200);
    const initialRoadmap = initialRoadmapRes.json().roadmap;
    expect(initialRoadmap.upNext.skillId).toBe(5001);

    // Complete Wave 1 step (5001: Kotlin Null Safety & Type System)
    const stepId = initialRoadmap.upNext.id;
    const completeRes = await ctx.app.inject({
      method: 'POST',
      url: `/api/v1/profiles/${DEMO_PROFILE_ID}/roadmap/steps/${encodeURIComponent(stepId)}/complete`,
    });
    expect(completeRes.statusCode).toBe(200);
    const afterComplete = completeRes.json();
    expect(afterComplete.roadmap.completedCount).toBe(1);
    expect(afterComplete.diff.unlocked.length).toBeGreaterThan(0);

    // Add Spring Boot (80) and remove Gradle (5005) from active goal
    const modifyGoalRes = await ctx.app.inject({
      method: 'POST',
      url: `/api/v1/profiles/${DEMO_PROFILE_ID}/goal`,
      payload: {
        addSkills: [{ skillId: 80, requiredLevel: 2, priorityWeight: 1.2 }],
        removeSkillIds: [5005],
      },
    });
    expect(modifyGoalRes.statusCode).toBe(200);
    const modified = modifyGoalRes.json();
    expect(modified.diff.added).toContain('Spring Boot');
    expect(modified.diff.removed).toContain('Gradle & JVM Tooling');

    // Switch goal to Kotlin Android Developer -> preserves completed 5001
    const switchRes = await ctx.app.inject({
      method: 'POST',
      url: `/api/v1/profiles/${DEMO_PROFILE_ID}/goal`,
      payload: { goalId: GOAL_KOTLIN_ANDROID_ID },
    });
    expect(switchRes.statusCode).toBe(200);
    const switched = switchRes.json();
    expect(switched.roadmap.goalId).toBe(GOAL_KOTLIN_ANDROID_ID);
    expect(switched.diff.preservedCompleted).toContain('Kotlin Null Safety & Type System');
    expect(switched.diff.added).toContain('Jetpack Compose UI');

    // Reset demo profile restores initial goal and 0 completed steps
    const resetRes = await ctx.app.inject({
      method: 'POST',
      url: `/api/v1/profiles/${DEMO_PROFILE_ID}/reset`,
    });
    expect(resetRes.statusCode).toBe(200);
    expect(resetRes.json().profile.activeGoalId).toBe('goal-kotlin-dev');
    expect(resetRes.json().roadmap.completedCount).toBe(0);
  });

  it('updates profile skills and runs diagnostic quiz extension', async () => {
    ctx = await buildApp({ databasePath: ':memory:' });

    const updateRes = await ctx.app.inject({
      method: 'PUT',
      url: `/api/v1/profiles/${DEMO_PROFILE_ID}/skills`,
      payload: {
        skills: [{ skillId: 56, proficiency: 2, yearsExperience: 1 }], // Add Java Lv 2
      },
    });
    expect(updateRes.statusCode).toBe(200);
    expect(
      updateRes.json().profile.skills.some((s: { skillId: number }) => s.skillId === 56),
    ).toBe(true);

    const quizRes = await ctx.app.inject({
      method: 'GET',
      url: `/api/v1/extensions/quiz/${DEMO_PROFILE_ID}`,
    });
    expect(quizRes.statusCode).toBe(200);
    expect(quizRes.json().questions).toHaveLength(3);

    const submitRes = await ctx.app.inject({
      method: 'POST',
      url: '/api/v1/extensions/quiz/submit',
      payload: {
        profileId: DEMO_PROFILE_ID,
        answers: [
          { questionId: 'q-null-safety', selectedIndex: 0 },
          { questionId: 'q-data-sealed', selectedIndex: 1 },
          { questionId: 'q-coroutines', selectedIndex: 1 },
        ],
      },
    });
    expect(submitRes.statusCode).toBe(200);
    expect(submitRes.json().score).toBe(3);
  });
});
