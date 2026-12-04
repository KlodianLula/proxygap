import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { eq } from 'drizzle-orm';
import type { AppDb } from './client.js';
import {
  goals,
  goalSkills,
  prerequisiteEdges,
  profiles,
  profileSkills,
  skills,
  transferBridges,
} from './schema.js';
import {
  GRANULAR_KOTLIN_SKILLS,
  PREREQUISITE_EDGES,
  TRANSFER_BRIDGES,
} from '../domain/bridges.js';
import { recalculateAndPersistRoadmap } from '../services/roadmap-service.js';

interface RawTaxonomySkill {
  id: number;
  name: string;
  parent_id: number | null;
}

export const DEMO_PROFILE_ID = 'demo-dart-dev';
export const GOAL_KOTLIN_DEV_ID = 'goal-kotlin-dev';
export const GOAL_KOTLIN_ANDROID_ID = 'goal-kotlin-android';

function resolveSkillsJsonPath(): string {
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.resolve(currentDir, '../../../skills.json'),
    path.resolve(process.cwd(), 'skills.json'),
    path.resolve(process.cwd(), '../skills.json'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error('Could not locate read-only skills.json at repository root');
}

function inferDomainTag(skill: RawTaxonomySkill): string {
  const n = skill.name.toLowerCase();
  if (['dart', 'kotlin', 'java', 'python', 'javascript', 'typescript', 'golang', 'c++', 'c#', 'php'].includes(n)) {
    return 'language';
  }
  if (['flutter', 'android', 'ios', 'react native', 'mobile', 'firebase'].includes(n)) {
    return 'mobile';
  }
  if (['docker', 'kubernetes', 'devops', 'aws', 'azure', 'google cloud', 'terraform', 'linux', 'bash', 'github actions', 'gitlab'].includes(n)) {
    return 'devops';
  }
  if (['ai', 'ai engineering', 'rag', 'prompt engineering', 'openai api', 'machine learning', 'langchain', 'claude code', 'github copilot'].includes(n)) {
    return 'ai';
  }
  return 'engineering';
}

export function seedDatabase(db: AppDb): void {
  const rawJson = fs.readFileSync(resolveSkillsJsonPath(), 'utf-8');
  const taxonomySkills = JSON.parse(rawJson) as RawTaxonomySkill[];

  // 1. Seed read-only skills.json taxonomy
  for (const item of taxonomySkills) {
    db.insert(skills)
      .values({
        id: item.id,
        name: item.name,
        parentId: item.parent_id,
        source: 'taxonomy',
        domainTag: inferDomainTag(item),
        baseHours: 4,
      })
      .onConflictDoNothing()
      .run();
  }

  // 2. Layer granular Kotlin concepts
  for (const g of GRANULAR_KOTLIN_SKILLS) {
    db.insert(skills)
      .values({
        id: g.id,
        name: g.name,
        parentId: g.parentId,
        source: g.source,
        domainTag: g.domainTag,
        baseHours: g.baseHours,
      })
      .onConflictDoNothing()
      .run();
  }

  // 3. Seed prerequisite edges
  for (const [skillId, prerequisiteSkillId] of PREREQUISITE_EDGES) {
    db.insert(prerequisiteEdges)
      .values({ skillId, prerequisiteSkillId })
      .onConflictDoNothing()
      .run();
  }

  // 4. Seed transfer bridges (idempotent check)
  const existingBridge = db.select().from(transferBridges).limit(1).all();
  if (existingBridge.length === 0) {
    for (const b of TRANSFER_BRIDGES) {
      db.insert(transferBridges).values(b).run();
    }
  }

  // 5. Seed preset goals
  db.insert(goals)
    .values([
      {
        id: GOAL_KOTLIN_DEV_ID,
        slug: 'kotlin-developer',
        title: 'Kotlin Developer (Core & Backend)',
        targetStack: 'Kotlin',
        description:
          'Transition from Dart/Flutter to idiomatic Kotlin: null safety, data/sealed modeling, coroutines, Gradle, and Ktor HTTP APIs.',
        isPreset: 1,
      },
      {
        id: GOAL_KOTLIN_ANDROID_ID,
        slug: 'kotlin-android-developer',
        title: 'Kotlin Android Developer',
        targetStack: 'Kotlin / Android',
        description:
          'Transition from Flutter & Dart into native Android engineering with Kotlin, Coroutines, Jetpack Compose, and Firebase.',
        isPreset: 1,
      },
    ])
    .onConflictDoNothing()
    .run();

  const presetGoalSkills: Array<{
    goalId: string;
    skillId: number;
    requiredLevel: number;
    priorityWeight: number;
  }> = [
    // Goal 1: Kotlin Developer (Core & Backend)
    { goalId: GOAL_KOTLIN_DEV_ID, skillId: 5001, requiredLevel: 3, priorityWeight: 1.5 },
    { goalId: GOAL_KOTLIN_DEV_ID, skillId: 5002, requiredLevel: 3, priorityWeight: 1.4 },
    { goalId: GOAL_KOTLIN_DEV_ID, skillId: 5003, requiredLevel: 3, priorityWeight: 1.3 },
    { goalId: GOAL_KOTLIN_DEV_ID, skillId: 5004, requiredLevel: 3, priorityWeight: 1.4 },
    { goalId: GOAL_KOTLIN_DEV_ID, skillId: 5005, requiredLevel: 2, priorityWeight: 1.0 },
    { goalId: GOAL_KOTLIN_DEV_ID, skillId: 124, requiredLevel: 3, priorityWeight: 1.5 },
    { goalId: GOAL_KOTLIN_DEV_ID, skillId: 5006, requiredLevel: 2, priorityWeight: 1.2 },
    { goalId: GOAL_KOTLIN_DEV_ID, skillId: 377, requiredLevel: 3, priorityWeight: 1.0 },
    { goalId: GOAL_KOTLIN_DEV_ID, skillId: 233, requiredLevel: 2, priorityWeight: 0.9 },

    // Goal 2: Kotlin Android Developer
    { goalId: GOAL_KOTLIN_ANDROID_ID, skillId: 5001, requiredLevel: 3, priorityWeight: 1.5 },
    { goalId: GOAL_KOTLIN_ANDROID_ID, skillId: 5002, requiredLevel: 3, priorityWeight: 1.4 },
    { goalId: GOAL_KOTLIN_ANDROID_ID, skillId: 5003, requiredLevel: 3, priorityWeight: 1.3 },
    { goalId: GOAL_KOTLIN_ANDROID_ID, skillId: 5004, requiredLevel: 3, priorityWeight: 1.4 },
    { goalId: GOAL_KOTLIN_ANDROID_ID, skillId: 124, requiredLevel: 3, priorityWeight: 1.5 },
    { goalId: GOAL_KOTLIN_ANDROID_ID, skillId: 5007, requiredLevel: 3, priorityWeight: 1.4 },
    { goalId: GOAL_KOTLIN_ANDROID_ID, skillId: 110, requiredLevel: 3, priorityWeight: 1.3 },
    { goalId: GOAL_KOTLIN_ANDROID_ID, skillId: 139, requiredLevel: 2, priorityWeight: 1.0 },
    { goalId: GOAL_KOTLIN_ANDROID_ID, skillId: 233, requiredLevel: 2, priorityWeight: 0.9 },
  ];

  for (const gs of presetGoalSkills) {
    db.insert(goalSkills)
      .values({ ...gs, isCustomAdded: 0 })
      .onConflictDoNothing()
      .run();
  }

  // 6. Seed default Dart/Flutter developer profile if absent
  const existingProfile = db
    .select()
    .from(profiles)
    .where(eq(profiles.id, DEMO_PROFILE_ID))
    .get();

  if (!existingProfile) {
    const now = new Date().toISOString();
    db.insert(profiles)
      .values({
        id: DEMO_PROFILE_ID,
        name: 'Alex (Dart & Flutter Developer)',
        primaryStack: 'Dart',
        activeGoalId: GOAL_KOTLIN_DEV_ID,
        simulateAiFailure: 0,
        lastAdaptationDiffJson: null,
        createdAt: now,
        updatedAt: now,
      })
      .run();

    const initialSkills: Array<{ skillId: number; proficiency: number; yearsExperience: number }> = [
      { skillId: 186, proficiency: 4, yearsExperience: 3.5 }, // Dart
      { skillId: 42, proficiency: 3, yearsExperience: 3.0 }, // Flutter
      { skillId: 139, proficiency: 3, yearsExperience: 2.5 }, // Firebase
      { skillId: 377, proficiency: 3, yearsExperience: 3.0 }, // REST API
      { skillId: 233, proficiency: 3, yearsExperience: 4.0 }, // Git
      { skillId: 26, proficiency: 2, yearsExperience: 1.5 }, // TypeScript
      { skillId: 9, proficiency: 2, yearsExperience: 1.5 }, // React.js
    ];

    for (const ps of initialSkills) {
      db.insert(profileSkills)
        .values({ profileId: DEMO_PROFILE_ID, ...ps })
        .run();
    }

    recalculateAndPersistRoadmap(db, DEMO_PROFILE_ID, 'Initial Dart -> Kotlin roadmap');
  }
}
