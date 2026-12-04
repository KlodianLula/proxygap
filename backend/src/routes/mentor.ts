import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  MentorCoachBodySchema,
  MentorExerciseBodySchema,
  MentorExplainBodySchema,
  MentorReviewBodySchema,
} from '@proxygap/shared';
import type { MentorService } from '../ai/mentor-service.js';
import type { AppDb } from '../db/client.js';
import { getRoadmap } from '../services/roadmap-service.js';

export function registerMentorRoutes(
  app: FastifyInstance,
  deps: { db: AppDb; mentorService: MentorService },
): void {
  const r = app.withTypeProvider<ZodTypeProvider>();
  const { db, mentorService } = deps;

  r.post(
    '/api/v1/mentor/explain',
    { schema: { body: MentorExplainBodySchema } },
    async (request, reply) => {
      const result = await mentorService.runMentor({
        profileId: request.body.profileId,
        skillId: request.body.skillId,
        mode: 'explain',
        forceRefresh: request.body.forceRefresh,
      });
      if (!result) {
        return reply
          .code(404)
          .send({ error: { code: 'NOT_FOUND', message: 'Profile or skill not found' } });
      }
      return result;
    },
  );

  r.post(
    '/api/v1/mentor/exercise',
    { schema: { body: MentorExerciseBodySchema } },
    async (request, reply) => {
      const result = await mentorService.runMentor({
        profileId: request.body.profileId,
        skillId: request.body.skillId,
        mode: 'exercise',
        forceRefresh: request.body.forceRefresh,
      });
      if (!result) {
        return reply
          .code(404)
          .send({ error: { code: 'NOT_FOUND', message: 'Profile or skill not found' } });
      }
      return result;
    },
  );

  r.post(
    '/api/v1/mentor/review',
    { schema: { body: MentorReviewBodySchema } },
    async (request, reply) => {
      const result = await mentorService.runMentor({
        profileId: request.body.profileId,
        skillId: request.body.skillId,
        mode: 'review',
        promptInput: request.body.prompt,
        submission: request.body.submission,
      });
      if (!result) {
        return reply
          .code(404)
          .send({ error: { code: 'NOT_FOUND', message: 'Profile or skill not found' } });
      }
      return result;
    },
  );

  r.post(
    '/api/v1/mentor/coach',
    { schema: { body: MentorCoachBodySchema } },
    async (request, reply) => {
      const roadmap = getRoadmap(db, request.body.profileId);
      if (!roadmap) {
        return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Profile not found' } });
      }
      const focusSkillId = roadmap.upNext?.skillId ?? roadmap.steps[0]?.skillId ?? 5001;
      const result = await mentorService.runMentor({
        profileId: request.body.profileId,
        skillId: focusSkillId,
        mode: 'coach',
        question: request.body.question,
      });
      if (!result) {
        return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Skill not found' } });
      }
      return result;
    },
  );
}
