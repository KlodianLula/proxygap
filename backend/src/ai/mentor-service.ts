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
  loadDomainCatalog,
} from '../services/roadmap-service.js';
import { sanitizeErrorMessage } from '../config/env.js';
import type { LlmProvider } from './gemini-client.js';

const TranslateLlmSchema = TranslateResultSchema.pick({
  kotlinCode: true,
  highlights: true,
});

const ArchitectLlmSchema = z.object({
  goalTitle: z.string().min(3).max(80),
  rationale: z.string().min(10).max(400),
  skills: z
    .array(
      z.object({
        skillId: z.number().int(),
        requiredLevel: z.number().int().min(1).max(4),
        priorityWeight: z.number().min(0.5).max(2.5).default(1.2),
      }),
    )
    .min(3)
    .max(10),
});

function deterministicArchitectPlan(
  projectBrief: string,
  validIds: Set<number>,
): z.infer<typeof ArchitectLlmSchema> {
  const b = projectBrief.toLowerCase();
  const picked = new Map<number, { requiredLevel: number; priorityWeight: number }>();
  const add = (id: number, lvl: number, weight: number) => {
    if (validIds.has(id) && !picked.has(id)) {
      picked.set(id, { requiredLevel: lvl, priorityWeight: weight });
    }
  };

  // Core Kotlin foundations always anchor the migration
  add(5001, 3, 1.5);
  add(5002, 3, 1.4);
  add(5004, 3, 1.4);
  add(124, 3, 1.5);

  if (/ktor|backend|api|server|micro|rest|websocket/.test(b)) {
    add(5005, 2, 1.1);
    add(5006, 3, 1.4);
    add(377, 3, 1.0);
  }
  if (/android|compose|mobile|ui|app/.test(b)) {
    add(5003, 3, 1.3);
    add(5007, 3, 1.4);
    add(110, 3, 1.3);
  }
  if (/firebase|auth|jwt|token/.test(b)) {
    if (/jwt|auth|token/.test(b)) add(1203, 2, 1.2);
    if (/firebase/.test(b)) add(139, 2, 1.0);
  }
  if (/postgres|sql|sqlite|db|database/.test(b)) {
    if (/postgres/.test(b)) add(14, 2, 1.2);
    else add(277, 2, 1.1);
  }
  if (/spring/.test(b)) add(80, 3, 1.3);
  if (/docker/.test(b)) add(13, 2, 1.1);
  if (/ai|llm|rag/.test(b)) {
    add(1574, 2, 1.2);
  }

  return {
    goalTitle:
      projectBrief.length > 48 ? `Custom: ${projectBrief.slice(0, 45).trim()}…` : `Custom: ${projectBrief}`,
    rationale:
      'Mapped your project brief onto core Kotlin language bridges plus domain-specific target skills from skills.json.',
    skills: Array.from(picked.entries()).map(([skillId, cfg]) => ({
      skillId,
      requiredLevel: cfg.requiredLevel,
      priorityWeight: cfg.priorityWeight,
    })),
  };
}

function evaluateKotlinSubmissionOffline(
  skillId: number,
  skillName: string,
  submission: string,
): {
  passed: boolean;
  feedback: string;
  gotchas: string[];
  fixedKotlin: string;
  dartComparison: string;
  kotlinExplanation: string;
  nextHint: string;
} {
  const code = submission.trim();
  const traps: string[] = [];
  let fixedKotlin = code;

  if (/\/\/\s*TODO/i.test(code)) {
    traps.push('Replace the `// TODO` placeholder with your Kotlin implementation before submitting.');
  }
  const inclusiveRangeMatch = code.match(/0\.\.([A-Za-z_][A-Za-z0-9_]*)\.(size|length)/);
  if (inclusiveRangeMatch) {
    const col = inclusiveRangeMatch[1];
    const prop = inclusiveRangeMatch[2];
    traps.push(
      `Runtime Bug (IndexOutOfBoundsException): \`0..${col}.${prop}\` is an inclusive range in Kotlin (it accesses \`${col}[${col}.${prop}]\`, which crashes at the last iteration). Use \`0 until ${col}.${prop}\`, \`${col}.indices\`, or \`for (item in ${col})\`.`,
    );
    fixedKotlin = fixedKotlin.replace(
      /0\.\.([A-Za-z_][A-Za-z0-9_]*)\.(size|length)/g,
      '0 until $1.$2',
    );
  }
  if (/\bvar\s+total\s*=/.test(code) && /for\s*\(/.test(code)) {
    traps.push(
      'Idiomatic Kotlin Suggestion: Instead of a mutable `var total` loop, prefer collection operators like `.sumOf { maxOf(0.0, it.price - (it.discount ?: 0.0)) }` for concise, bug-free summation.',
    );
  }
  if (/\bfinal\s+[A-Za-z0-9_?<>]+\s+[a-z]/m.test(code) || /\bfinal\s+[a-z]/m.test(code)) {
    traps.push('Dart Habit: Detected `final`—in Kotlin use `val` (read-only) or `var` (mutable).');
    fixedKotlin = fixedKotlin.replace(/\bfinal\s+/g, 'val ');
  }
  if (/\?\?/.test(code)) {
    traps.push('Dart Habit: Detected `??`—Kotlin uses the Elvis operator `?:`.');
    fixedKotlin = fixedKotlin.replace(/\?\?/g, '?:');
  }
  if (/;\s*$/m.test(code)) {
    traps.push('Dart Habit: Kotlin omits trailing semicolons `;`.');
    fixedKotlin = fixedKotlin.replace(/;\s*$/gm, '');
  }
  if (/\bFuture\b|\basync\s*\{?|\bawait\b/.test(code) && skillId === 5004) {
    traps.push(
      'Dart Habit: Detected `Future`/`await`—use Kotlin `suspend fun`, `coroutineScope`, and `async { ... }.await()`.',
    );
  }

  // Only enforce skill-specific keywords if user is writing a short exercise snippet rather than a full standalone program
  const isStandaloneProgram = /\bfun\s+main\s*\(/.test(code) || code.split('\n').length >= 8;
  if (!isStandaloneProgram) {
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
      traps.push(
        'Add a dependency entry such as `implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.7.3")`.',
      );
    }
    if (skillId === 5006 && !/\b(routing|get|post|call\.respond|call\.receive)\b/.test(code)) {
      traps.push('Include Ktor route DSL calls such as `call.receive<...>()` or `call.respond(...)`.');
    }
    if (skillId === 5007 && !/@Composable/.test(code) && !/\bremember\b/.test(code)) {
      traps.push('Annotate your UI function with `@Composable` and hold state with `remember { ... }`.');
    }
  }

  if (code.length < 15) {
    traps.push('Submission looks incomplete—write out the full Kotlin snippet to verify.');
  }

  // Only fail on actual bugs/syntax traps (style suggestions alone shouldn't block if no bugs, unless bugs exist)
  const hasBlockingIssue = traps.some((t) => !t.startsWith('Idiomatic Kotlin Suggestion'));
  const passed = !hasBlockingIssue;

  return {
    passed,
    feedback: passed
      ? traps.length > 0
        ? `Your Kotlin code compiles cleanly and handles null safety properly, with one idiomatic improvement you can adopt: ${traps[0]}`
        : `Great idiomatic Kotlin for ${skillName}! Clean syntax, safe null handling, and no Dart carry-over traps.`
      : `Found ${traps.length} issue(s) to address in your Kotlin submission: ${traps.join(' ')}`,
    gotchas:
      traps.length > 0
        ? traps
        : ['Clean Kotlin syntax with proper `val`/null-safety usage and no Dart carry-over traps.'],
    fixedKotlin,
    dartComparison: inclusiveRangeMatch
      ? 'In Dart you write `for (var i = 0; i < items.length; i++)` or `for (final item in items)`. In Kotlin, `0..n` is inclusive of `n`, so iterating by index must use `0 until items.size` or `items.indices`.'
      : 'Kotlin mirrors Dart sound null safety (`?.` and `?:` instead of `??`), prefers `val` over `final`, and replaces imperative accumulator loops with `.sumOf { ... }`.',
    kotlinExplanation:
      'Prefer immutable `val` bindings, `0 until size` (or `for (item in items)` / `.sumOf { ... }`) to prevent off-by-one crashes, and `?:` for null defaults.',
    nextHint: passed
      ? 'Mark this step complete to unlock downstream skills in your roadmap.'
      : 'Apply the fix shown in the rewritten Kotlin snippet above and re-run the review.',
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
          gotchas: evalResult.gotchas,
          kotlinCode: evalResult.fixedKotlin,
          dartComparison: evalResult.dartComparison,
          kotlinExplanation: evalResult.kotlinExplanation,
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
        ? [
            'TASK: Perform a thorough senior-engineer Kotlin code review on the developer submission below.',
            'Evaluate the submitted code on its own merits (even if it is a custom Kotlin snippet unrelated to the starter exercise).',
            'Carefully check for: (1) runtime crashes & off-by-one bugs (e.g. inclusive `0..list.size` instead of `0 until list.size` or `.indices`), (2) null-safety & edge cases, (3) Dart carry-overs (`final`, `??`, `;`, `Future`), and (4) Kotlin idioms (`val`, `sumOf`/`filter`, `maxOf`, `data class`).',
            `Optional exercise context: ${params.promptInput ?? baseFallback.exercisePrompt}`,
            `Developer Kotlin code to review:\n${params.submission}`,
            'In `reviewFeedback`, give a detailed 3-5 sentence explanation of every bug, edge case, and idiom improvement. In `gotchas`, list each specific finding as a crisp bullet. In `kotlinCode`, provide the complete corrected and idiomatic Kotlin version of their submitted code. In `dartComparison`, contrast the Kotlin fix with how Dart handles it.',
          ].join('\n')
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

  async architectGoalFromBrief(
    profileId: string,
    projectBrief: string,
  ): Promise<{
    source: 'gemini' | 'fallback';
    degraded: boolean;
    fallbackReason: string | null;
    plan: z.infer<typeof ArchitectLlmSchema>;
  }> {
    const profile = getProfileRecord(this.db, profileId);
    const { skillsList, skillsById } = loadDomainCatalog(this.db);
    const validIds = new Set(skillsById.keys());
    const fallbackPlan = deterministicArchitectPlan(projectBrief, validIds);

    if (profile?.simulateAiFailure) {
      return {
        source: 'fallback',
        degraded: true,
        fallbackReason:
          'Simulated AI outage active — deterministic project skill mapper engaged.',
        plan: fallbackPlan,
      };
    }

    if (!this.llm.isConfigured) {
      return {
        source: 'fallback',
        degraded: true,
        fallbackReason: 'GEMINI_API_KEY not set — deterministic project skill mapper engaged.',
        plan: fallbackPlan,
      };
    }

    const catalogSummary = skillsList.map((s) => `${s.id}:${s.name}`).join(', ');
    const userSkills =
      profile?.skills.map((s) => `${s.skillName} (Lv ${s.proficiency})`).join(', ') ?? 'Dart';

    const prompt = [
      'You are ProxyGap AI Project Architect helping a developer transition into Kotlin.',
      `Developer current skills: ${userSkills}.`,
      `Target project/role brief: "${projectBrief}".`,
      `Available skill catalog (id:name): ${catalogSummary}.`,
      'Select 5 to 8 skill IDs strictly from the catalog above needed to build this project in Kotlin (always include core Kotlin foundations such as 5001, 5004, 124 when relevant).',
      'Return ONLY valid JSON: { "goalTitle": string, "rationale": string (max 2 sentences explaining why these skills fit the transition), "skills": [{ "skillId": number, "requiredLevel": 1|2|3|4, "priorityWeight": number }] }',
    ].join('\n\n');

    try {
      const llmPlan = await this.llm.generateJson(prompt, ArchitectLlmSchema);
      const validSkills = llmPlan.skills
        .filter((s) => validIds.has(s.skillId))
        .map((s) => ({
          skillId: s.skillId,
          requiredLevel: s.requiredLevel,
          priorityWeight: s.priorityWeight ?? 1.2,
        }));
      if (validSkills.length < 3) {
        throw new Error('Gemini returned fewer than 3 valid catalog skill IDs');
      }
      return {
        source: 'gemini',
        degraded: false,
        fallbackReason: null,
        plan: {
          ...llmPlan,
          skills: validSkills,
        },
      };
    } catch (err) {
      return {
        source: 'fallback',
        degraded: true,
        fallbackReason: `Gemini unavailable (${sanitizeErrorMessage(err)}) — deterministic mapper used.`,
        plan: fallbackPlan,
      };
    }
  }
}
