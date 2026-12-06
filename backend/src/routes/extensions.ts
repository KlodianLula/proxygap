import { eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import {
  ArchitectGoalBodySchema,
  QuizSubmitBodySchema,
  TranslateBodySchema,
  type QuizQuestion,
} from '@proxygap/shared';
import type { MentorService } from '../ai/mentor-service.js';
import type { AppDb } from '../db/client.js';
import { goals, goalSkills, profiles, profileSkills } from '../db/schema.js';
import {
  computeGapAnalysis,
  getGoalsWithSkills,
  getProfileRecord,
  recalculateAndPersistRoadmap,
} from '../services/roadmap-service.js';

export const DIAGNOSTIC_QUIZ: QuizQuestion[] = [
  {
    id: 'q-null-safety',
    skillId: 5001,
    skillName: 'Kotlin Null Safety & Type System',
    prompt: 'Which Kotlin expression is the idiomatic equivalent of Dart `final name = user?.name ?? "Guest";`?',
    dartContext: 'Dart uses `final` and `??` for null coalescing.',
    options: [
      'val name = user?.name ?: "Guest"',
      'final name = user?.name ?? "Guest"',
      'var name = user!!.name || "Guest"',
      'const val name = user?.name :? "Guest"',
    ],
    correctIndex: 0,
    explanation: 'Kotlin uses `val` for read-only references and the Elvis operator `?:` instead of Dart `??`.',
  },
  {
    id: 'q-data-sealed',
    skillId: 5002,
    skillName: 'Data Classes & Sealed Hierarchies',
    prompt: 'What gives you automatic `equals`, `hashCode`, `toString`, and `copy()` in Kotlin without codegen?',
    dartContext: 'In Dart, teams often rely on `freezed` or manual `copyWith` overrides.',
    options: [
      '@Immutable class User(val id: String)',
      'data class User(val id: String)',
      'record class User(final String id)',
      'struct User(val id: String)',
    ],
    correctIndex: 1,
    explanation: 'Kotlin `data class` generates structural equality, `toString()`, destructuring, and `copy()` natively.',
  },
  {
    id: 'q-coroutines',
    skillId: 5004,
    skillName: 'Coroutines & Structured Concurrency',
    prompt: 'How do you write a non-blocking async function in Kotlin compared to Dart `Future<User> load() async`?',
    dartContext: 'Dart wraps async return types in `Future<T>` and awaits them inside `async` functions.',
    options: [
      'async fun load(): Future<User>',
      'suspend fun load(): User',
      'isolate fun load(): User',
      'thread fun load(): Deferred<User>',
    ],
    correctIndex: 1,
    explanation: 'Kotlin uses the `suspend` modifier directly on the function signature and returns `User` without wrapping in `Future`.',
  },
];

export function registerExtensionRoutes(
  app: FastifyInstance,
  deps: { db: AppDb; mentorService: MentorService },
): void {
  const r = app.withTypeProvider<ZodTypeProvider>();
  const { db, mentorService } = deps;

  r.post(
    '/api/v1/extensions/translate',
    { schema: { body: TranslateBodySchema } },
    async (request) => {
      return mentorService.translateDartCode(request.body.profileId, request.body.dartCode);
    },
  );

  r.get(
    '/api/v1/extensions/quiz/:profileId',
    { schema: { params: z.object({ profileId: z.string().min(1) }) } },
    async (request, reply) => {
      const profile = getProfileRecord(db, request.params.profileId);
      if (!profile) {
        return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Profile not found' } });
      }
      return {
        questions: DIAGNOSTIC_QUIZ.map(({ correctIndex: _hidden, ...q }) => q),
      };
    },
  );

  r.post(
    '/api/v1/extensions/quiz/submit',
    { schema: { body: QuizSubmitBodySchema } },
    async (request, reply) => {
      const { profileId, answers } = request.body;
      const existing = db.select().from(profiles).where(eq(profiles.id, profileId)).get();
      if (!existing) {
        return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Profile not found' } });
      }

      const questionById = new Map(DIAGNOSTIC_QUIZ.map((q) => [q.id, q]));
      const results = answers.map((ans) => {
        const q = questionById.get(ans.questionId);
        if (!q) {
          return {
            questionId: ans.questionId,
            skillId: 0,
            skillName: 'Unknown',
            correct: false,
            explanation: 'Question not found.',
          };
        }
        const correct = ans.selectedIndex === q.correctIndex;
        if (correct) {
          // Calibrate starting Kotlin proficiency to at least Level 2 (Intermediate)
          db.insert(profileSkills)
            .values({
              profileId,
              skillId: q.skillId,
              proficiency: 2,
              yearsExperience: 0.2,
            })
            .onConflictDoUpdate({
              target: [profileSkills.profileId, profileSkills.skillId],
              set: { proficiency: 2 },
            })
            .run();
        }
        return {
          questionId: q.id,
          skillId: q.skillId,
          skillName: q.skillName,
          correct,
          explanation: q.explanation,
        };
      });

      const score = results.filter((x) => x.correct).length;
      const rec = recalculateAndPersistRoadmap(
        db,
        profileId,
        `Diagnostic quiz calibrated (${score}/${results.length} correct)`,
      );

      return {
        score,
        total: results.length,
        results,
        profile: getProfileRecord(db, profileId),
        gapAnalysis: computeGapAnalysis(db, profileId),
        roadmap: rec?.roadmap ?? null,
        diff: rec?.diff ?? null,
      };
    },
  );

  r.post(
    '/api/v1/extensions/architect',
    { schema: { body: ArchitectGoalBodySchema } },
    async (request, reply) => {
      const { profileId, projectBrief } = request.body;
      const existing = db.select().from(profiles).where(eq(profiles.id, profileId)).get();
      if (!existing) {
        return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Profile not found' } });
      }

      const result = await mentorService.architectGoalFromBrief(profileId, projectBrief);
      const customGoalId = 'goal-ai-custom';

      db.insert(goals)
        .values({
          id: customGoalId,
          slug: 'ai-project-blueprint',
          title: result.plan.goalTitle,
          targetStack: 'Kotlin',
          description: result.plan.rationale,
          isPreset: 0,
        })
        .onConflictDoUpdate({
          target: goals.id,
          set: {
            title: result.plan.goalTitle,
            description: result.plan.rationale,
          },
        })
        .run();

      db.delete(goalSkills).where(eq(goalSkills.goalId, customGoalId)).run();
      for (const s of result.plan.skills) {
        db.insert(goalSkills)
          .values({
            goalId: customGoalId,
            skillId: s.skillId,
            requiredLevel: s.requiredLevel,
            priorityWeight: s.priorityWeight,
            isCustomAdded: 1,
          })
          .onConflictDoNothing()
          .run();
      }

      db.update(profiles)
        .set({ activeGoalId: customGoalId, updatedAt: new Date().toISOString() })
        .where(eq(profiles.id, profileId))
        .run();

      const rec = recalculateAndPersistRoadmap(
        db,
        profileId,
        `AI Project Blueprint: ${result.plan.goalTitle}`,
        { preserveCompletedAcrossGoals: true },
      );

      return {
        architectResult: {
          source: result.source,
          degraded: result.degraded,
          fallbackReason: result.fallbackReason,
          goalTitle: result.plan.goalTitle,
          rationale: result.plan.rationale,
          selectedSkillCount: result.plan.skills.length,
        },
        profile: getProfileRecord(db, profileId),
        goals: getGoalsWithSkills(db),
        gapAnalysis: computeGapAnalysis(db, profileId),
        roadmap: rec?.roadmap ?? null,
        diff: rec?.diff ?? null,
      };
    },
  );
}
