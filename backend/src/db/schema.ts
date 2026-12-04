import { integer, primaryKey, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const skills = sqliteTable('skills', {
  id: integer('id').primaryKey(),
  name: text('name').notNull(),
  parentId: integer('parent_id'),
  source: text('source').notNull(), // 'taxonomy' | 'granular' | 'custom'
  domainTag: text('domain_tag').notNull(),
  baseHours: real('base_hours').notNull().default(4),
});

export const prerequisiteEdges = sqliteTable(
  'prerequisite_edges',
  {
    skillId: integer('skill_id')
      .notNull()
      .references(() => skills.id, { onDelete: 'cascade' }),
    prerequisiteSkillId: integer('prerequisite_skill_id')
      .notNull()
      .references(() => skills.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.skillId, t.prerequisiteSkillId] })],
);

export const transferBridges = sqliteTable('transfer_bridges', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  fromSkillId: integer('from_skill_id')
    .notNull()
    .references(() => skills.id, { onDelete: 'cascade' }),
  toSkillId: integer('to_skill_id')
    .notNull()
    .references(() => skills.id, { onDelete: 'cascade' }),
  transferType: text('transfer_type').notNull(), // 'direct_transfer' | 'adaptable'
  credit: real('credit').notNull(),
  bridgeSummary: text('bridge_summary').notNull(),
  dartSnippet: text('dart_snippet').notNull(),
  kotlinSnippet: text('kotlin_snippet').notNull(),
});

export const profiles = sqliteTable('profiles', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  primaryStack: text('primary_stack').notNull(),
  activeGoalId: text('active_goal_id').notNull(),
  simulateAiFailure: integer('simulate_ai_failure').notNull().default(0),
  lastAdaptationDiffJson: text('last_adaptation_diff_json'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const profileSkills = sqliteTable(
  'profile_skills',
  {
    profileId: text('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    skillId: integer('skill_id')
      .notNull()
      .references(() => skills.id, { onDelete: 'cascade' }),
    proficiency: integer('proficiency').notNull(),
    yearsExperience: real('years_experience').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.profileId, t.skillId] })],
);

export const goals = sqliteTable('goals', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  targetStack: text('target_stack').notNull(),
  description: text('description').notNull(),
  isPreset: integer('is_preset').notNull().default(1),
});

export const goalSkills = sqliteTable(
  'goal_skills',
  {
    goalId: text('goal_id')
      .notNull()
      .references(() => goals.id, { onDelete: 'cascade' }),
    skillId: integer('skill_id')
      .notNull()
      .references(() => skills.id, { onDelete: 'cascade' }),
    requiredLevel: integer('required_level').notNull(),
    priorityWeight: real('priority_weight').notNull().default(1),
    isCustomAdded: integer('is_custom_added').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.goalId, t.skillId] })],
);

export const roadmapSteps = sqliteTable('roadmap_steps', {
  id: text('id').primaryKey(),
  profileId: text('profile_id')
    .notNull()
    .references(() => profiles.id, { onDelete: 'cascade' }),
  goalId: text('goal_id')
    .notNull()
    .references(() => goals.id, { onDelete: 'cascade' }),
  skillId: integer('skill_id')
    .notNull()
    .references(() => skills.id, { onDelete: 'cascade' }),
  wave: integer('wave').notNull(),
  orderIndex: integer('order_index').notNull(),
  status: text('status').notNull(), // 'locked' | 'ready' | 'in_progress' | 'completed'
  classification: text('classification').notNull(),
  rawGap: real('raw_gap').notNull(),
  transferCredit: real('transfer_credit').notNull(),
  effectiveGap: real('effective_gap').notNull(),
  estimatedHours: real('estimated_hours').notNull(),
  hoursSaved: real('hours_saved').notNull(),
  completedAt: text('completed_at'),
});

export const mentorCache = sqliteTable('mentor_cache', {
  cacheKey: text('cache_key').primaryKey(),
  skillId: integer('skill_id').notNull(),
  mode: text('mode').notNull(),
  payloadJson: text('payload_json').notNull(),
  source: text('source').notNull(),
  createdAt: text('created_at').notNull(),
});

export const mentorInteractions = sqliteTable('mentor_interactions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  profileId: text('profile_id')
    .notNull()
    .references(() => profiles.id, { onDelete: 'cascade' }),
  skillId: integer('skill_id').notNull(),
  mode: text('mode').notNull(),
  source: text('source').notNull(),
  degraded: integer('degraded').notNull().default(0),
  createdAt: text('created_at').notNull(),
});
