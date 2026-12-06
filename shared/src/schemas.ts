import { z } from 'zod';

export const SkillSourceSchema = z.enum(['taxonomy', 'granular', 'custom']);
export type SkillSource = z.infer<typeof SkillSourceSchema>;

export const TransferTypeSchema = z.enum(['direct_transfer', 'adaptable']);
export type TransferType = z.infer<typeof TransferTypeSchema>;

export const GapClassificationSchema = z.enum([
  'covered',
  'direct_transfer',
  'adaptable',
  'net_new',
]);
export type GapClassification = z.infer<typeof GapClassificationSchema>;

export const StepStatusSchema = z.enum(['locked', 'ready', 'in_progress', 'completed']);
export type StepStatus = z.infer<typeof StepStatusSchema>;

export const MentorModeSchema = z.enum(['explain', 'exercise', 'review', 'coach']);
export type MentorMode = z.infer<typeof MentorModeSchema>;

export const ProficiencySchema = z.number().int().min(0).max(4);
export const RequiredLevelSchema = z.number().int().min(1).max(4);

export const SkillNodeSchema = z.object({
  id: z.number().int(),
  name: z.string().min(1).max(100),
  parentId: z.number().int().nullable(),
  source: SkillSourceSchema,
  domainTag: z.string(),
  baseHours: z.number().positive(),
});
export type SkillNode = z.infer<typeof SkillNodeSchema>;

export const PrerequisiteEdgeSchema = z.object({
  skillId: z.number().int(),
  prerequisiteSkillId: z.number().int(),
});
export type PrerequisiteEdge = z.infer<typeof PrerequisiteEdgeSchema>;

export const TransferBridgeSchema = z.object({
  id: z.number().int(),
  fromSkillId: z.number().int(),
  toSkillId: z.number().int(),
  transferType: TransferTypeSchema,
  credit: z.number().min(0).max(0.75),
  bridgeSummary: z.string(),
  dartSnippet: z.string(),
  kotlinSnippet: z.string(),
});
export type TransferBridge = z.infer<typeof TransferBridgeSchema>;

export const ProfileSkillSchema = z.object({
  skillId: z.number().int(),
  skillName: z.string(),
  parentId: z.number().int().nullable(),
  source: SkillSourceSchema,
  proficiency: ProficiencySchema,
  yearsExperience: z.number().min(0).max(50),
});
export type ProfileSkill = z.infer<typeof ProfileSkillSchema>;

export const UpsertProfileSkillInputSchema = z.object({
  skillId: z.number().int().positive(),
  proficiency: ProficiencySchema,
  yearsExperience: z.number().min(0).max(50).default(0),
});

export const UpdateProfileSkillsBodySchema = z.object({
  skills: z.array(UpsertProfileSkillInputSchema),
  removeSkillIds: z.array(z.number().int().positive()).optional(),
});
export type UpdateProfileSkillsBody = z.infer<typeof UpdateProfileSkillsBodySchema>;

export const CreateCustomSkillBodySchema = z.object({
  name: z.string().trim().min(2).max(80),
  parentId: z.number().int().positive().nullable().default(null),
  domainTag: z.string().trim().min(1).max(40).default('custom'),
  baseHours: z.number().min(0.5).max(40).default(4),
  prerequisiteSkillIds: z.array(z.number().int().positive()).default([]),
});
export type CreateCustomSkillBody = z.infer<typeof CreateCustomSkillBodySchema>;

export const GoalSkillSchema = z.object({
  skillId: z.number().int(),
  skillName: z.string(),
  parentId: z.number().int().nullable(),
  source: SkillSourceSchema,
  requiredLevel: RequiredLevelSchema,
  priorityWeight: z.number().positive(),
  isCustomAdded: z.boolean(),
});
export type GoalSkill = z.infer<typeof GoalSkillSchema>;

export const LearningGoalSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  targetStack: z.string(),
  description: z.string(),
  isPreset: z.boolean(),
  skills: z.array(GoalSkillSchema),
});
export type LearningGoal = z.infer<typeof LearningGoalSchema>;

export const DeveloperProfileSchema = z.object({
  id: z.string(),
  name: z.string(),
  primaryStack: z.string(),
  activeGoalId: z.string(),
  simulateAiFailure: z.boolean(),
  skills: z.array(ProfileSkillSchema),
});
export type DeveloperProfile = z.infer<typeof DeveloperProfileSchema>;

export const SwitchGoalBodySchema = z.object({
  goalId: z.string().min(1).optional(),
  addSkills: z
    .array(
      z.object({
        skillId: z.number().int().positive(),
        requiredLevel: RequiredLevelSchema.default(2),
        priorityWeight: z.number().min(0.5).max(3).default(1),
      }),
    )
    .optional(),
  removeSkillIds: z.array(z.number().int().positive()).optional(),
});
export type SwitchGoalBody = z.infer<typeof SwitchGoalBodySchema>;

export const GapItemSchema = z.object({
  skillId: z.number().int(),
  skillName: z.string(),
  categoryName: z.string().nullable(),
  source: SkillSourceSchema,
  isCustomAdded: z.boolean(),
  currentLevel: ProficiencySchema,
  requiredLevel: RequiredLevelSchema,
  rawGap: z.number().min(0),
  transferCredit: z.number().min(0),
  effectiveGap: z.number().min(0),
  classification: GapClassificationSchema,
  estimatedHours: z.number().min(0),
  hoursSaved: z.number().min(0),
  matchedFromSkillName: z.string().nullable(),
  bridgeSummary: z.string().nullable(),
  dartSnippet: z.string().nullable(),
  kotlinSnippet: z.string().nullable(),
});
export type GapItem = z.infer<typeof GapItemSchema>;

export const GapAnalysisResultSchema = z.object({
  profileId: z.string(),
  goalId: z.string(),
  goalTitle: z.string(),
  targetStack: z.string(),
  readinessPercent: z.number().min(0).max(100),
  totalRequiredSkills: z.number().int(),
  coveredCount: z.number().int(),
  transferableCount: z.number().int(),
  netNewCount: z.number().int(),
  totalEstimatedHours: z.number().min(0),
  totalHoursSaved: z.number().min(0),
  items: z.array(GapItemSchema),
});
export type GapAnalysisResult = z.infer<typeof GapAnalysisResultSchema>;

export const RoadmapStepSchema = z.object({
  id: z.string(),
  skillId: z.number().int(),
  skillName: z.string(),
  categoryName: z.string().nullable(),
  wave: z.number().int().min(1),
  orderIndex: z.number().int().min(0),
  status: StepStatusSchema,
  classification: GapClassificationSchema,
  rawGap: z.number().min(0),
  transferCredit: z.number().min(0),
  effectiveGap: z.number().min(0),
  estimatedHours: z.number().min(0),
  hoursSaved: z.number().min(0),
  prerequisiteSkillIds: z.array(z.number().int()),
  prerequisiteNames: z.array(z.string()),
  matchedFromSkillName: z.string().nullable(),
  bridgeSummary: z.string().nullable(),
  completedAt: z.string().nullable(),
});
export type RoadmapStep = z.infer<typeof RoadmapStepSchema>;

export const AdaptationDiffSchema = z.object({
  preservedCompleted: z.array(z.string()),
  added: z.array(z.string()),
  removed: z.array(z.string()),
  unlocked: z.array(z.string()),
  reordered: z.array(z.string()),
  summary: z.string(),
  timestamp: z.string(),
});
export type AdaptationDiff = z.infer<typeof AdaptationDiffSchema>;

export const RoadmapResultSchema = z.object({
  profileId: z.string(),
  goalId: z.string(),
  goalTitle: z.string(),
  targetStack: z.string(),
  readinessPercent: z.number().min(0).max(100),
  completedCount: z.number().int(),
  totalActionableCount: z.number().int(),
  upNext: RoadmapStepSchema.nullable(),
  steps: z.array(RoadmapStepSchema),
  lastAdaptationDiff: AdaptationDiffSchema.nullable(),
});
export type RoadmapResult = z.infer<typeof RoadmapResultSchema>;

export const MentorExplainBodySchema = z.object({
  profileId: z.string().min(1),
  skillId: z.number().int().positive(),
  forceRefresh: z.boolean().default(false),
});

export const MentorExerciseBodySchema = z.object({
  profileId: z.string().min(1),
  skillId: z.number().int().positive(),
  forceRefresh: z.boolean().default(false),
});

export const MentorReviewBodySchema = z.object({
  profileId: z.string().min(1),
  skillId: z.number().int().positive(),
  prompt: z.string().min(1),
  submission: z.string().trim().min(1).max(8000),
});

export const MentorCoachBodySchema = z.object({
  profileId: z.string().min(1),
  question: z.string().trim().min(1).max(2000).optional(),
});

export const ReviewIssueCategorySchema = z.enum([
  'Runtime Bug',
  'Dart Carry-Over Trap',
  'Idiomatic Kotlin',
]);
export type ReviewIssueCategory = z.infer<typeof ReviewIssueCategorySchema>;

export const ReviewIssueSchema = z.object({
  category: ReviewIssueCategorySchema,
  title: z.string(),
  explanation: z.string(),
});
export type ReviewIssue = z.infer<typeof ReviewIssueSchema>;

export const StructuredReviewSchema = z.object({
  passed: z.boolean(),
  headline: z.string(),
  issues: z.array(ReviewIssueSchema),
  correctedCode: z.string(),
  dartKotlinContrast: z.string(),
});
export type StructuredReview = z.infer<typeof StructuredReviewSchema>;

export const MentorPayloadSchema = z.object({
  title: z.string(),
  mentalModelAnchor: z.string(),
  dartComparison: z.string(),
  kotlinExplanation: z.string(),
  dartCode: z.string(),
  kotlinCode: z.string(),
  gotchas: z.array(z.string()),
  exercisePrompt: z.string().optional(),
  starterCode: z.string().optional(),
  hint: z.string().optional(),
  reviewPassed: z.boolean().optional(),
  reviewFeedback: z.string().optional(),
  structuredReview: StructuredReviewSchema.optional(),
  recommendedNextStep: z.string().optional(),
});
export type MentorPayload = z.infer<typeof MentorPayloadSchema>;

export const MentorResponseSchema = z.object({
  mode: MentorModeSchema,
  skillId: z.number().int(),
  skillName: z.string(),
  source: z.enum(['gemini', 'cache', 'fallback']),
  degraded: z.boolean(),
  fallbackReason: z.string().nullable(),
  data: MentorPayloadSchema,
});
export type MentorResponse = z.infer<typeof MentorResponseSchema>;

export const TranslateBodySchema = z.object({
  profileId: z.string().min(1).default('demo-dart-dev'),
  dartCode: z.string().trim().min(1).max(6000),
});

export const TranslateResultSchema = z.object({
  source: z.enum(['gemini', 'fallback']),
  degraded: z.boolean(),
  fallbackReason: z.string().nullable(),
  kotlinCode: z.string(),
  highlights: z.array(
    z.object({
      dartConstruct: z.string(),
      kotlinEquivalent: z.string(),
      note: z.string(),
    }),
  ),
});
export type TranslateResult = z.infer<typeof TranslateResultSchema>;

export const QuizQuestionSchema = z.object({
  id: z.string(),
  skillId: z.number().int(),
  skillName: z.string(),
  prompt: z.string(),
  dartContext: z.string(),
  options: z.array(z.string()).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanation: z.string(),
});
export type QuizQuestion = z.infer<typeof QuizQuestionSchema>;

export const QuizSubmitBodySchema = z.object({
  profileId: z.string().min(1),
  answers: z.array(
    z.object({
      questionId: z.string(),
      selectedIndex: z.number().int().min(0).max(3),
    }),
  ),
});

export const ArchitectGoalBodySchema = z.object({
  profileId: z.string().min(1).default('demo-dart-dev'),
  projectBrief: z.string().trim().min(5).max(500),
});

export const ArchitectGoalResultSchema = z.object({
  source: z.enum(['gemini', 'fallback']),
  degraded: z.boolean(),
  fallbackReason: z.string().nullable(),
  goalTitle: z.string(),
  rationale: z.string(),
  selectedSkillCount: z.number().int(),
});
export type ArchitectGoalResult = z.infer<typeof ArchitectGoalResultSchema>;
