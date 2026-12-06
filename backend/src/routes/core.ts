import { and, eq, sql } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import {
  CreateCustomSkillBodySchema,
  SwitchGoalBodySchema,
  UpdateProfileSkillsBodySchema,
} from '@proxygap/shared';
import type { AppEnv } from '../config/env.js';
import type { AppDb } from '../db/client.js';
import {
  goals,
  goalSkills,
  prerequisiteEdges,
  profiles,
  profileSkills,
  roadmapSteps,
  skills,
} from '../db/schema.js';
import {
  DEMO_PROFILE_ID,
  GOAL_KOTLIN_DEV_ID,
  seedDatabase,
} from '../db/seed.js';
import {
  computeGapAnalysis,
  getGoalById,
  getGoalsWithSkills,
  getProfileRecord,
  getRoadmap,
  loadDomainCatalog,
  recalculateAndPersistRoadmap,
} from '../services/roadmap-service.js';

export function registerCoreRoutes(
  app: FastifyInstance,
  deps: { db: AppDb; env: AppEnv },
): void {
  const r = app.withTypeProvider<ZodTypeProvider>();
  const { db, env } = deps;

  r.get('/api/v1/health', async () => ({
    ok: true,
    service: 'proxygap-api',
    stack: 'TypeScript (Node.js)',
    aiConfigured: Boolean(env.GEMINI_API_KEY && env.GEMINI_API_KEY.trim().length > 0),
    model: env.GEMINI_MODEL,
  }));

  r.get('/api/v1/skills', async () => {
    const { skillsList, edges, bridges } = loadDomainCatalog(db);
    return { skills: skillsList, edges, bridges };
  });

  r.post(
    '/api/v1/skills',
    {
      schema: {
        body: CreateCustomSkillBodySchema,
      },
    },
    async (request, reply) => {
      const body = request.body;
      const maxRow = db
        .select({ maxId: sql<number>`coalesce(max(${skills.id}), 9999)` })
        .from(skills)
        .get();
      const nextId = Math.max(10000, (maxRow?.maxId ?? 9999) + 1);

      db.insert(skills)
        .values({
          id: nextId,
          name: body.name,
          parentId: body.parentId,
          source: 'custom',
          domainTag: body.domainTag,
          baseHours: body.baseHours,
        })
        .run();

      for (const prereqId of body.prerequisiteSkillIds) {
        if (prereqId !== nextId) {
          db.insert(prerequisiteEdges)
            .values({ skillId: nextId, prerequisiteSkillId: prereqId })
            .onConflictDoNothing()
            .run();
        }
      }

      const created = {
        id: nextId,
        name: body.name,
        parentId: body.parentId,
        source: 'custom' as const,
        domainTag: body.domainTag,
        baseHours: body.baseHours,
      };
      return reply.code(201).send({ skill: created });
    },
  );

  r.get(
    '/api/v1/profiles/:id',
    {
      schema: {
        params: z.object({ id: z.string().min(1) }),
      },
    },
    async (request, reply) => {
      const profile = getProfileRecord(db, request.params.id);
      if (!profile) {
        return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Profile not found' } });
      }
      return { profile };
    },
  );

  r.put(
    '/api/v1/profiles/:id/skills',
    {
      schema: {
        params: z.object({ id: z.string().min(1) }),
        body: UpdateProfileSkillsBodySchema,
      },
    },
    async (request, reply) => {
      const { id } = request.params;
      const existing = db.select().from(profiles).where(eq(profiles.id, id)).get();
      if (!existing) {
        return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Profile not found' } });
      }

      for (const removeId of request.body.removeSkillIds ?? []) {
        db.delete(profileSkills)
          .where(and(eq(profileSkills.profileId, id), eq(profileSkills.skillId, removeId)))
          .run();
      }

      for (const item of request.body.skills) {
        if (item.proficiency === 0) {
          db.delete(profileSkills)
            .where(and(eq(profileSkills.profileId, id), eq(profileSkills.skillId, item.skillId)))
            .run();
          continue;
        }
        const skillExists = db
          .select({ id: skills.id })
          .from(skills)
          .where(eq(skills.id, item.skillId))
          .get();
        if (!skillExists) {
          return reply.code(400).send({
            error: { code: 'INVALID_SKILL', message: `Skill ${item.skillId} does not exist` },
          });
        }
        db.insert(profileSkills)
          .values({
            profileId: id,
            skillId: item.skillId,
            proficiency: item.proficiency,
            yearsExperience: item.yearsExperience,
          })
          .onConflictDoUpdate({
            target: [profileSkills.profileId, profileSkills.skillId],
            set: {
              proficiency: item.proficiency,
              yearsExperience: item.yearsExperience,
            },
          })
          .run();
      }

      const rec = recalculateAndPersistRoadmap(db, id, 'Skill profile updated');
      const profile = getProfileRecord(db, id);
      const gapAnalysis = computeGapAnalysis(db, id);
      return {
        profile,
        gapAnalysis,
        roadmap: rec?.roadmap ?? null,
        diff: rec?.diff ?? null,
      };
    },
  );

  r.patch(
    '/api/v1/profiles/:id/settings',
    {
      schema: {
        params: z.object({ id: z.string().min(1) }),
        body: z.object({ simulateAiFailure: z.boolean() }),
      },
    },
    async (request, reply) => {
      const { id } = request.params;
      const existing = db.select().from(profiles).where(eq(profiles.id, id)).get();
      if (!existing) {
        return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Profile not found' } });
      }
      db.update(profiles)
        .set({
          simulateAiFailure: request.body.simulateAiFailure ? 1 : 0,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(profiles.id, id))
        .run();

      return { profile: getProfileRecord(db, id) };
    },
  );

  r.get('/api/v1/goals', async () => {
    return { goals: getGoalsWithSkills(db) };
  });

  r.post(
    '/api/v1/profiles/:id/goal',
    {
      schema: {
        params: z.object({ id: z.string().min(1) }),
        body: SwitchGoalBodySchema,
      },
    },
    async (request, reply) => {
      const { id } = request.params;
      const profileRow = db.select().from(profiles).where(eq(profiles.id, id)).get();
      if (!profileRow) {
        return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Profile not found' } });
      }

      const targetGoalId = request.body.goalId ?? profileRow.activeGoalId;
      const goalExists = db.select().from(goals).where(eq(goals.id, targetGoalId)).get();
      if (!goalExists) {
        return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Goal not found' } });
      }

      const goalSwitched = targetGoalId !== profileRow.activeGoalId;
      if (goalSwitched) {
        db.update(profiles)
          .set({ activeGoalId: targetGoalId, updatedAt: new Date().toISOString() })
          .where(eq(profiles.id, id))
          .run();
      }

      for (const removeId of request.body.removeSkillIds ?? []) {
        db.delete(goalSkills)
          .where(and(eq(goalSkills.goalId, targetGoalId), eq(goalSkills.skillId, removeId)))
          .run();
      }

      for (const addItem of request.body.addSkills ?? []) {
        const skillExists = db
          .select({ id: skills.id })
          .from(skills)
          .where(eq(skills.id, addItem.skillId))
          .get();
        if (!skillExists) {
          return reply.code(400).send({
            error: { code: 'INVALID_SKILL', message: `Skill ${addItem.skillId} does not exist` },
          });
        }
        db.insert(goalSkills)
          .values({
            goalId: targetGoalId,
            skillId: addItem.skillId,
            requiredLevel: addItem.requiredLevel,
            priorityWeight: addItem.priorityWeight,
            isCustomAdded: 1,
          })
          .onConflictDoUpdate({
            target: [goalSkills.goalId, goalSkills.skillId],
            set: {
              requiredLevel: addItem.requiredLevel,
              priorityWeight: addItem.priorityWeight,
            },
          })
          .run();
      }

      const reason = goalSwitched
        ? `Goal switched to ${goalExists.title}`
        : 'Goal requirements updated';

      const rec = recalculateAndPersistRoadmap(db, id, reason, {
        preserveCompletedAcrossGoals: goalSwitched,
      });

      return {
        profile: getProfileRecord(db, id),
        goal: getGoalById(db, targetGoalId),
        gapAnalysis: computeGapAnalysis(db, id),
        roadmap: rec?.roadmap ?? null,
        diff: rec?.diff ?? null,
      };
    },
  );

  r.get(
    '/api/v1/profiles/:id/gap-analysis',
    {
      schema: {
        params: z.object({ id: z.string().min(1) }),
      },
    },
    async (request, reply) => {
      const gapAnalysis = computeGapAnalysis(db, request.params.id);
      if (!gapAnalysis) {
        return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Profile not found' } });
      }
      return { gapAnalysis };
    },
  );

  r.get(
    '/api/v1/profiles/:id/roadmap',
    {
      schema: {
        params: z.object({ id: z.string().min(1) }),
      },
    },
    async (request, reply) => {
      const roadmap = getRoadmap(db, request.params.id);
      if (!roadmap) {
        return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Profile not found' } });
      }
      return { roadmap };
    },
  );

  r.post(
    '/api/v1/profiles/:id/roadmap/steps/:stepId/complete',
    {
      schema: {
        params: z.object({ id: z.string().min(1), stepId: z.string().min(1) }),
      },
    },
    async (request, reply) => {
      const { id, stepId } = request.params;
      const stepRow = db
        .select()
        .from(roadmapSteps)
        .where(and(eq(roadmapSteps.id, stepId), eq(roadmapSteps.profileId, id)))
        .get();
      if (!stepRow) {
        return reply
          .code(404)
          .send({ error: { code: 'NOT_FOUND', message: 'Roadmap step not found' } });
      }

      const goalSkillRow = db
        .select()
        .from(goalSkills)
        .where(
          and(eq(goalSkills.goalId, stepRow.goalId), eq(goalSkills.skillId, stepRow.skillId)),
        )
        .get();

      const targetLevel = goalSkillRow?.requiredLevel ?? 2;
      const existingPS = db
        .select()
        .from(profileSkills)
        .where(
          and(eq(profileSkills.profileId, id), eq(profileSkills.skillId, stepRow.skillId)),
        )
        .get();

      const nextProficiency = Math.max(existingPS?.proficiency ?? 0, targetLevel);

      db.update(roadmapSteps)
        .set({
          status: 'completed',
          effectiveGap: 0,
          estimatedHours: 0,
          completedAt: new Date().toISOString(),
        })
        .where(eq(roadmapSteps.id, stepId))
        .run();

      db.insert(profileSkills)
        .values({
          profileId: id,
          skillId: stepRow.skillId,
          proficiency: nextProficiency,
          yearsExperience: existingPS?.yearsExperience ?? 0.1,
        })
        .onConflictDoUpdate({
          target: [profileSkills.profileId, profileSkills.skillId],
          set: { proficiency: nextProficiency },
        })
        .run();

      const skillRow = db
        .select({ name: skills.name })
        .from(skills)
        .where(eq(skills.id, stepRow.skillId))
        .get();

      const rec = recalculateAndPersistRoadmap(
        db,
        id,
        `Completed ${skillRow?.name ?? 'step'}`,
      );

      return {
        profile: getProfileRecord(db, id),
        gapAnalysis: computeGapAnalysis(db, id),
        roadmap: rec?.roadmap ?? null,
        diff: rec?.diff ?? null,
      };
    },
  );

  r.post(
    '/api/v1/profiles/:id/reset',
    {
      schema: {
        params: z.object({ id: z.string().min(1) }),
      },
    },
    async (request, reply) => {
      const { id } = request.params;
      if (id !== DEMO_PROFILE_ID) {
        return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Profile not found' } });
      }
      db.delete(profiles).where(eq(profiles.id, id)).run();
      db.delete(goals).where(eq(goals.id, 'goal-ai-custom')).run();
      db.delete(goalSkills).where(eq(goalSkills.isCustomAdded, 1)).run();
      seedDatabase(db);
      db.update(profiles)
        .set({ activeGoalId: GOAL_KOTLIN_DEV_ID })
        .where(eq(profiles.id, id))
        .run();

      return {
        profile: getProfileRecord(db, id),
        goals: getGoalsWithSkills(db),
        gapAnalysis: computeGapAnalysis(db, id),
        roadmap: getRoadmap(db, id),
      };
    },
  );
}
