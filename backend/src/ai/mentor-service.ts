import { eq } from 'drizzle-orm';
import { z } from 'zod';
import {
  MentorPayloadSchema,
  TranslateResultSchema,
  type MentorMode,
  type MentorPayload,
  type MentorResponse,
  type TranslateResult,
} from '@proxygap/shared';
import type { AppDb } from '../db/client.js';
import { mentorCache, mentorInteractions, skills } from '../db/schema.js';
import { buildGenericFallbackPayload, OFFLINE_MENTOR_PACK } from '../domain/bridges.js';
import {
  computeGapAnalysis,
  getGoalById,
  getProfileRecord,
  getRoadmap,
} from '../services/roadmap-service.js';
import { sanitizeErrorMessage } from '../config/env.js';
import type { LlmProvider } from './gemini-client.js';

const TranslateLlmSchema = TranslateResultSchema.pick({
  kotlinCode: true,
  highlights: true,
});

function evaluateKotlinSubmissionOffline(
  skillId: number,
  skillName: string,
  submission: string,
): { passed: boolean; feedback: string; nextHint: string } {
  const code = submission.trim();
  const traps: string[] = [];

  if (/\/\/\s*TODO/i.test(code)) {
    traps.push('Replace the `// TODO` placeholder with your Kotlin implementation before submitting.');
  }
  if (/\bfinal\s+[A-Za-z0-9_?<>]+\s+[a-z]/m.test(code) || /\bfinal\s+[a-z]/m.test(code)) {
    traps.push('Detected Dart `final`—in Kotlin use `val` (read-only) or `var` (mutable).');
  }
  if (/\?\?/.test(code)) {
    traps.push('Detected Dart null-coalescing `??`—Kotlin uses the Elvis operator `?:`.');
  }
  if (/;\s*$/m.test(code)) {
    traps.push('Kotlin omits trailing semicolons `;` (Dart habit).');
  }
  if (/\bFuture\b|\basync\s*\{?|\bawait\b/.test(code) && skillId === 5004) {
    traps.push(
      'Detected Dart `Future`/`await`—use Kotlin `suspend fun`, `coroutineScope`, and `async { ... }.await()`.',
    );
  }
  if (skillId === 5001 && !/\?\./.test(code) && !/\?:/.test(code) && !/\?/.test(code)) {
    traps.push('Use Kotlin null-safe operators (`?.` and `?:`) to handle nullable values cleanly.');
  }
  if (skillId === 5002 && !/\bdata\s+class\b|\bsealed\b|\bwhen\b/.test(code)) {
    traps.push('Include `data class`, `sealed interface/class`, or exhaustive `when`.');
  }
  if (skillId === 5003 && !/\bfun\s+[A-Za-z0-9_<>.]+\./.test(code) && !/\{/.test(code)) {
    traps.push('Define a receiver extension function (`fun Type.method()`) with collection lambdas.');
  }
  if (skillId === 5004 && !/\bsuspend\b|\bcoroutineScope\b|\basync\b|\bflow\b/.test(code)) {
    traps.push('Use `suspend`, `coroutineScope`, `async`, or `Flow` for structured concurrency.');
  }
  if (skillId === 5005 && !/\b(implementation|testImplementation|api)\s*\(/.test(code)) {
    traps.push('Add a dependency entry such as `implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.7.3")`.');
  }
  if (skillId === 5006 && !/\b(routing|get|post|call\.respond|call\.receive)\b/.test(code)) {
    traps.push('Include Ktor route DSL calls such as `call.receive<...>()` or `call.respond(...)`.');
  }
  if (skillId === 5007 && !/@Composable/.test(code) && !/\bremember\b/.test(code)) {
    traps.push('Annotate your UI function with `@Composable` and hold state with `remember { ... }`.');
  }

  if (code.length < 15) {
    traps.push('Submission looks incomplete—write out the full Kotlin snippet to verify.');
  }

  const passed = traps.length === 0;
  return {
    passed,
    feedback: passed
      ? `Great idiomatic Kotlin for ${skillName}! Clean syntax without Dart carry-over traps. You are ready to mark this step complete.`
      : `Good effort on ${skillName}, with ${traps.length} Dart-to-Kotlin adjustment(s): ${traps.join(' ')}`,
    nextHint: passed
      ? 'Mark this step complete to unlock downstream skills in your roadmap.'
      : traps[0] ?? 'Review the Dart vs Kotlin comparison and try again.',
  };
}

export function deterministicDartToKotlinTranslate(dartCode: string): TranslateResult {
  const highlights: TranslateResult['highlights'] = [];
  let out = dartCode;

  if (/\bfinal\b/.test(out)) {
    out = out.replace(/\bfinal\s+/g, 'val ');
    highlights.push({
      dartConstruct: 'final',
      kotlinEquivalent: 'val',
      note: 'Single-assignment read-only variable.',
    });
  }
  if (/\?\?/.test(out)) {
    out = out.replace(/\?\?/g, '?:');
    highlights.push({
      dartConstruct: '??',
      kotlinEquivalent: '?:',
      note: 'Elvis operator replaces Dart null-coalescing.',
    });
  }
  if (/Future<([^>]+)>/.test(out)) {
    out = out.replace(/Future<([^>]+)>\s+(\w+)\s*\(([^)]*)\)\s+async\s*\{/g, 'suspend fun $2($3): $1 {');
    highlights.push({
      dartConstruct: 'Future<T> ... async',
      kotlinEquivalent: 'suspend fun (...): T',
      note: 'Kotlin suspends directly instead of wrapping return types in Future.',
    });
  }
  if (/\bawait\s+/.test(out)) {
    out = out.replace(/\bawait\s+/g, '');
    highlights.push({
      dartConstruct: 'await expr',
      kotlinEquivalent: 'direct call inside suspend',
      note: 'Suspend functions wait sequentially without an explicit `await` keyword.',
    });
  }
  if (/;\s*$/m.test(out)) {
    out = out.replace(/;\s*$/gm, '');
    highlights.push({
      dartConstruct: 'trailing ;',
      kotlinEquivalent: 'omitted',
      note: 'Semicolons are optional and non-idiomatic in Kotlin.',
    });
  }
  if (/=>/.test(out)) {
    out = out.replace(/\s*=>\s*/g, ' = ');
    highlights.push({
      dartConstruct: '=> expr',
      kotlinEquivalent: '= expr',
      note: 'Single-expression functions use `=` instead of `=>`.',
    });
  }

  if (highlights.length === 0) {
    highlights.push({
      dartConstruct: 'Dart expression',
      kotlinEquivalent: 'Kotlin expression',
      note: 'Syntax mapped cleanly using idiomatic Kotlin conventions (`val`, type-after-colon, no semicolons).',
    });
  }

  return {
    source: 'fallback',
    degraded: true,
    fallbackReason: 'Using deterministic Dart-to-Kotlin pattern translator',
    kotlinCode: out,
    highlights,
  };
}

export class MentorService {
  constructor(
    private readonly db: AppDb,
    private readonly llm: LlmProvider,
  ) {}

  private logInteraction(
    profileId: string,
    skillId: number,
    mode: MentorMode,
    source: 'gemini' | 'cache' | 'fallback',
    degraded: boolean,
  ): void {
    this.db
      .insert(mentorInteractions)
      .values({
        profileId,
        skillId,
        mode,
        source,
        degraded: degraded ? 1 : 0,
        createdAt: new Date().toISOString(),
      })
      .run();
  }

  async runMentor(params: {
    profileId: string;
    skillId: number;
    mode: MentorMode;
    forceRefresh?: boolean;
    promptInput?: string;
    submission?: string;
    question?: string;
  }): Promise<MentorResponse | null> {
    const profile = getProfileRecord(this.db, params.profileId);
    if (!profile) return null;

    const skillRow = this.db.select().from(skills).where(eq(skills.id, params.skillId)).get();
    if (!skillRow) return null;

    const goal = getGoalById(this.db, profile.activeGoalId);
    const roadmap = getRoadmap(this.db, profile.id);
    const gap = computeGapAnalysis(this.db, profile.id);
    const gapItem = gap?.items.find((i) => i.skillId === params.skillId);
    const baseFallback =
      OFFLINE_MENTOR_PACK[params.skillId] ??
      buildGenericFallbackPayload(skillRow.name, profile.primaryStack);

    const cacheKey = `${profile.primaryStack}:${goal?.targetStack ?? 'Kotlin'}:${params.skillId}:${params.mode}:L${gapItem?.currentLevel ?? 0}`;
    const cacheable = params.mode === 'explain' || params.mode === 'exercise';

    if (cacheable && !params.forceRefresh && !profile.simulateAiFailure) {
      const cached = this.db
        .select()
        .from(mentorCache)
        .where(eq(mentorCache.cacheKey, cacheKey))
        .get();
      if (cached) {
        try {
          const parsed = MentorPayloadSchema.parse(JSON.parse(cached.payloadJson));
          this.logInteraction(profile.id, params.skillId, params.mode, 'cache', false);
          return {
            mode: params.mode,
            skillId: params.skillId,
            skillName: skillRow.name,
            source: 'cache',
            degraded: false,
            fallbackReason: null,
            data: parsed,
          };
        } catch {
          // Ignore corrupt cache row and continue
        }
      }
    }

    const buildFallbackResponse = (reason: string): MentorResponse => {
      let data: MentorPayload = { ...baseFallback };

      if (params.mode === 'review' && params.submission) {
        const evalResult = evaluateKotlinSubmissionOffline(
          params.skillId,
          skillRow.name,
          params.submission,
        );
        data = {
          ...baseFallback,
          reviewPassed: evalResult.passed,
          reviewFeedback: evalResult.feedback,
          recommendedNextStep: evalResult.nextHint,
        };
      } else if (params.mode === 'coach') {
        const upNext = roadmap?.upNext;
        data = {
          ...baseFallback,
          title: 'Next-Step Study Coach',
          recommendedNextStep: upNext
            ? `Study "${upNext.skillName}" (Wave ${upNext.wave}, ~${upNext.estimatedHours}h) next. ${upNext.bridgeSummary ?? 'Complete this foundation to unlock downstream skills.'}`
            : 'All actionable roadmap steps are complete! Try switching goals or adding advanced skills.',
        };
      }

      this.logInteraction(profile.id, params.skillId, params.mode, 'fallback', true);
      return {
        mode: params.mode,
        skillId: params.skillId,
        skillName: skillRow.name,
        source: 'fallback',
        degraded: true,
        fallbackReason: reason,
        data,
      };
    };

    if (profile.simulateAiFailure) {
      return buildFallbackResponse(
        'Simulated AI outage active — deterministic Dart-to-Kotlin fallback mentor engaged.',
      );
    }

    if (!this.llm.isConfigured) {
      return buildFallbackResponse(
        'GEMINI_API_KEY not set — deterministic Dart-to-Kotlin fallback mentor engaged.',
      );
    }

    const userSkillsSummary = profile.skills
      .map((s) => `${s.skillName} (Lv ${s.proficiency}/4)`)
      .join(', ');

    const prompt = [
      'You are ProxyGap, an expert developer mentor specializing in Dart/Flutter -> Kotlin transitions.',
      `Developer skills: ${userSkillsSummary}.`,
      `Active goal: ${goal?.title ?? 'Kotlin Developer'} (Target: ${goal?.targetStack ?? 'Kotlin'}).`,
      `Current skill focus: "${skillRow.name}" (classification: ${gapItem?.classification ?? 'gap'}, bridge: ${gapItem?.bridgeSummary ?? 'none'}).`,
      `Mode: ${params.mode}.`,
      params.mode === 'review'
        ? `Exercise prompt: ${params.promptInput ?? baseFallback.exercisePrompt}\nDeveloper submission:\n${params.submission}`
        : '',
      params.mode === 'coach'
        ? `Up Next step in deterministic roadmap: ${roadmap?.upNext?.skillName ?? 'None'}. User question: ${params.question ?? 'What should I study next and why?'}`
        : '',
      'Return ONLY valid JSON matching this exact shape:',
      JSON.stringify({
        title: 'string',
        mentalModelAnchor: 'string (connect explicitly to Dart/Flutter)',
        dartComparison: 'string',
        kotlinExplanation: 'string',
        dartCode: 'string',
        kotlinCode: 'string',
        gotchas: ['string'],
        exercisePrompt: 'string (optional)',
        starterCode: 'string (optional)',
        hint: 'string (optional)',
        reviewPassed: 'boolean (required in review mode)',
        reviewFeedback: 'string (required in review mode)',
        recommendedNextStep: 'string (optional)',
      }),
    ]
      .filter(Boolean)
      .join('\n\n');

    try {
      const payload = await this.llm.generateJson(prompt, MentorPayloadSchema);

      if (cacheable) {
        this.db
          .insert(mentorCache)
          .values({
            cacheKey,
            skillId: params.skillId,
            mode: params.mode,
            payloadJson: JSON.stringify(payload),
            source: 'gemini',
            createdAt: new Date().toISOString(),
          })
          .onConflictDoUpdate({
            target: mentorCache.cacheKey,
            set: {
              payloadJson: JSON.stringify(payload),
              createdAt: new Date().toISOString(),
            },
          })
          .run();
      }

      this.logInteraction(profile.id, params.skillId, params.mode, 'gemini', false);
      return {
        mode: params.mode,
        skillId: params.skillId,
        skillName: skillRow.name,
        source: 'gemini',
        degraded: false,
        fallbackReason: null,
        data: payload,
      };
    } catch (err) {
      const safeReason = sanitizeErrorMessage(err);
      return buildFallbackResponse(`Gemini unavailable (${safeReason}) — deterministic fallback active.`);
    }
  }

  async translateDartCode(profileId: string, dartCode: string): Promise<TranslateResult> {
    const profile = getProfileRecord(this.db, profileId);
    const fallback = deterministicDartToKotlinTranslate(dartCode);

    if (profile?.simulateAiFailure) {
      return {
        ...fallback,
        fallbackReason: 'Simulated AI outage active — deterministic Dart-to-Kotlin translator used.',
      };
    }
    if (!this.llm.isConfigured) {
      return {
        ...fallback,
        fallbackReason: 'GEMINI_API_KEY not set — deterministic Dart-to-Kotlin translator used.',
      };
    }

    const prompt = [
      'Translate the following Dart snippet into idiomatic Kotlin, and list key semantic construct differences.',
      'Return ONLY valid JSON: { "kotlinCode": string, "highlights": [{ "dartConstruct": string, "kotlinEquivalent": string, "note": string }] }',
      `Dart code:\n${dartCode}`,
    ].join('\n\n');

    try {
      const result = await this.llm.generateJson(prompt, TranslateLlmSchema);
      return {
        source: 'gemini',
        degraded: false,
        fallbackReason: null,
        kotlinCode: result.kotlinCode,
        highlights: result.highlights,
      };
    } catch (err) {
      return {
        ...fallback,
        fallbackReason: `Gemini unavailable (${sanitizeErrorMessage(err)}) — deterministic translator used.`,
      };
    }
  }
}
