import { afterEach, describe, expect, it } from 'vitest';
import type { z } from 'zod';
import type { LlmProvider } from '../src/ai/gemini-client.js';
import { buildApp, type AppContext } from '../src/app.js';
import { sanitizeErrorMessage } from '../src/config/env.js';
import { DEMO_PROFILE_ID } from '../src/db/seed.js';

describe('AI Mentor resilience and fallback', () => {
  let ctx: AppContext | null = null;

  afterEach(async () => {
    if (ctx) {
      await ctx.app.close();
      ctx = null;
    }
  });

  it('uses Gemini response and caches repeated calls', async () => {
    let calls = 0;
    const okProvider: LlmProvider = {
      isConfigured: true,
      async generateJson<T>(_prompt: string, schema: z.ZodType<T>): Promise<T> {
        calls += 1;
        return schema.parse({
          title: 'Live Gemini Null Safety Bridge',
          mentalModelAnchor: 'Dart sound null safety transfers directly.',
          dartComparison: 'Dart ?? becomes Kotlin ?:',
          kotlinExplanation: 'Use val and ?: for clean null defaults.',
          dartCode: 'final x = a ?? "b";',
          kotlinCode: 'val x = a ?: "b"',
          gotchas: ['Avoid !! unless guaranteed non-null.'],
        });
      },
    };

    ctx = await buildApp({ databasePath: ':memory:', llmProvider: okProvider });

    const first = await ctx.app.inject({
      method: 'POST',
      url: '/api/v1/mentor/explain',
      payload: { profileId: DEMO_PROFILE_ID, skillId: 5001 },
    });
    expect(first.statusCode).toBe(200);
    expect(first.json().source).toBe('gemini');
    expect(first.json().degraded).toBe(false);

    const second = await ctx.app.inject({
      method: 'POST',
      url: '/api/v1/mentor/explain',
      payload: { profileId: DEMO_PROFILE_ID, skillId: 5001 },
    });
    expect(second.statusCode).toBe(200);
    expect(second.json().source).toBe('cache');
    expect(calls).toBe(1);
  });

  it('degrades gracefully with HTTP 200 fallback on 429 rate limit, timeout, or invalid JSON', async () => {
    const failingProvider: LlmProvider = {
      isConfigured: true,
      async generateJson(): Promise<never> {
        throw new Error('429 RESOURCE_EXHAUSTED: Quota exceeded');
      },
    };

    ctx = await buildApp({ databasePath: ':memory:', llmProvider: failingProvider });

    const res = await ctx.app.inject({
      method: 'POST',
      url: '/api/v1/mentor/explain',
      payload: { profileId: DEMO_PROFILE_ID, skillId: 5004 },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.source).toBe('fallback');
    expect(body.degraded).toBe(true);
    expect(body.fallbackReason).toContain('429');
    expect(body.data.kotlinCode).toContain('suspend');

    // Offline code review catches Dart habits like `final` and `??`
    const reviewRes = await ctx.app.inject({
      method: 'POST',
      url: '/api/v1/mentor/review',
      payload: {
        profileId: DEMO_PROFILE_ID,
        skillId: 5001,
        prompt: 'Upper name',
        submission: 'fun safeUpperName(name: String?): String { final x = name ?? "ANON"; return x; }',
      },
    });
    expect(reviewRes.statusCode).toBe(200);
    expect(reviewRes.json().degraded).toBe(true);
    expect(reviewRes.json().data.reviewPassed).toBe(false);
    const reviewIssues = reviewRes.json().data.structuredReview.issues as Array<{
      explanation: string;
    }>;
    expect(reviewIssues.some((i) => i.explanation.includes('`?:`'))).toBe(true);
    expect(reviewIssues.some((i) => i.explanation.includes('`val`'))).toBe(true);

    // Untouched starter code containing // TODO must never pass offline review
    const todoRes = await ctx.app.inject({
      method: 'POST',
      url: '/api/v1/mentor/review',
      payload: {
        profileId: DEMO_PROFILE_ID,
        skillId: 5005,
        prompt: 'Add kotlinx-serialization-json',
        submission: 'dependencies {\n  // TODO\n}',
      },
    });
    expect(todoRes.statusCode).toBe(200);
    expect(todoRes.json().data.reviewPassed).toBe(false);
    expect(todoRes.json().data.structuredReview.issues[0].title).toContain('TODO');

    // Standalone Kotlin snippet with inclusive 0..items.size off-by-one bug + var loop applies all fixes
    const rangeBugRes = await ctx.app.inject({
      method: 'POST',
      url: '/api/v1/mentor/review',
      payload: {
        profileId: DEMO_PROFILE_ID,
        skillId: 5001,
        prompt: 'Null safety exercise',
        submission: [
          'data class CartItem(val name: String, val price: Double, val discount: Double?)',
          'fun calculateTotal(items: List<CartItem>): Double {',
          '  var total = 0.0',
          '  for (i in 0..items.size) {',
          '    val item = items[i]',
          '    val finalPrice = item.price - (item.discount ?: 0.0)',
          '    if (finalPrice > 0) total += finalPrice',
          '  }',
          '  return total',
          '}',
        ].join('\n'),
      },
    });
    expect(rangeBugRes.statusCode).toBe(200);
    const sr = rangeBugRes.json().data.structuredReview;
    expect(sr.passed).toBe(false);
    expect(sr.issues.some((i: { category: string }) => i.category === 'Runtime Bug')).toBe(true);
    expect(sr.issues.some((i: { category: string }) => i.category === 'Idiomatic Kotlin')).toBe(
      true,
    );
    expect(sr.correctedCode).toContain('items.sumOf');
    expect(sr.correctedCode).not.toContain('0..items.size');
  });

  it('engages fallback immediately when simulateAiFailure is toggled on', async () => {
    let calls = 0;
    const okProvider: LlmProvider = {
      isConfigured: true,
      async generateJson(): Promise<never> {
        calls += 1;
        throw new Error('Should not be called when simulated outage is active');
      },
    };

    ctx = await buildApp({ databasePath: ':memory:', llmProvider: okProvider });

    await ctx.app.inject({
      method: 'PATCH',
      url: `/api/v1/profiles/${DEMO_PROFILE_ID}/settings`,
      payload: { simulateAiFailure: true },
    });

    const translateRes = await ctx.app.inject({
      method: 'POST',
      url: '/api/v1/extensions/translate',
      payload: {
        profileId: DEMO_PROFILE_ID,
        dartCode: 'final name = user?.name ?? "Guest";',
      },
    });
    expect(translateRes.statusCode).toBe(200);
    expect(translateRes.json().degraded).toBe(true);
    expect(translateRes.json().kotlinCode).toContain('val name');
    expect(translateRes.json().kotlinCode).toContain('?:');
    expect(calls).toBe(0);
  });

  it('redacts API keys from sanitized error diagnostics', () => {
    const fakeKey = 'AIzaSyTestFakeKey1234567890abcdefg';
    const sanitized = sanitizeErrorMessage(
      new Error(`Request failed with key ${fakeKey}`),
      fakeKey,
    );
    expect(sanitized).not.toContain(fakeKey);
    expect(sanitized).toContain('[REDACTED_KEY]');
  });

  it('architects a custom project roadmap via Gemini or deterministic fallback', async () => {
    const okProvider: LlmProvider = {
      isConfigured: true,
      async generateJson<T>(_prompt: string, schema: z.ZodType<T>): Promise<T> {
        return schema.parse({
          goalTitle: 'Flutter -> Ktor + JWT Backend',
          rationale: 'Bridges Dart async habits to Ktor, Coroutines, and JWT auth.',
          skills: [
            { skillId: 5001, requiredLevel: 3, priorityWeight: 1.5 },
            { skillId: 5004, requiredLevel: 3, priorityWeight: 1.4 },
            { skillId: 124, requiredLevel: 3, priorityWeight: 1.5 },
            { skillId: 5006, requiredLevel: 3, priorityWeight: 1.4 },
            { skillId: 1203, requiredLevel: 2, priorityWeight: 1.2 }, // JWT from skills.json
          ],
        });
      },
    };

    ctx = await buildApp({ databasePath: ':memory:', llmProvider: okProvider });

    const liveRes = await ctx.app.inject({
      method: 'POST',
      url: '/api/v1/extensions/architect',
      payload: {
        profileId: DEMO_PROFILE_ID,
        projectBrief: 'Migrate Flutter app to Kotlin Ktor with JWT auth',
      },
    });
    expect(liveRes.statusCode).toBe(200);
    expect(liveRes.json().architectResult.source).toBe('gemini');
    expect(liveRes.json().roadmap.steps.some((s: { skillId: number }) => s.skillId === 1203)).toBe(
      true,
    );

    // Toggle outage -> fallback keyword mapper still creates custom blueprint at HTTP 200
    await ctx.app.inject({
      method: 'PATCH',
      url: `/api/v1/profiles/${DEMO_PROFILE_ID}/settings`,
      payload: { simulateAiFailure: true },
    });

    const fallbackRes = await ctx.app.inject({
      method: 'POST',
      url: '/api/v1/extensions/architect',
      payload: {
        profileId: DEMO_PROFILE_ID,
        projectBrief: 'Build Kotlin Ktor API with PostgreSQL and JWT',
      },
    });
    expect(fallbackRes.statusCode).toBe(200);
    expect(fallbackRes.json().architectResult.source).toBe('fallback');
    expect(fallbackRes.json().architectResult.degraded).toBe(true);
    expect(
      fallbackRes.json().roadmap.steps.some((s: { skillId: number }) => s.skillId === 14),
    ).toBe(true);
  });

  it('uses rubric-driven StructuredReviewSchema when Gemini reviews code live', async () => {
    const reviewProvider: LlmProvider = {
      isConfigured: true,
      async generateJson<T>(_prompt: string, schema: z.ZodType<T>): Promise<T> {
        return schema.parse({
          passed: false,
          headline: 'Found 1 Runtime Bug',
          issues: [
            {
              category: 'Runtime Bug',
              title: 'Off-by-one inclusive range',
              explanation: '`0..items.size` throws IndexOutOfBoundsException.',
            },
          ],
          correctedCode: 'fun calculateTotal(items: List<CartItem>): Double = items.sumOf { maxOf(0.0, it.price - (it.discount ?: 0.0)) }',
          dartKotlinContrast: 'Dart uses `for (var i = 0; i < items.length; i++)`, whereas Kotlin `0..size` is inclusive.',
        });
      },
    };

    ctx = await buildApp({ databasePath: ':memory:', llmProvider: reviewProvider });
    const res = await ctx.app.inject({
      method: 'POST',
      url: '/api/v1/mentor/review',
      payload: {
        profileId: DEMO_PROFILE_ID,
        skillId: 5001,
        prompt: 'Review code',
        submission: 'for (i in 0..items.size) { println(items[i]) }',
      },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().source).toBe('gemini');
    expect(res.json().data.structuredReview.headline).toBe('Found 1 Runtime Bug');
    expect(res.json().data.structuredReview.issues[0].category).toBe('Runtime Bug');
  });
});
