import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import * as schema from './schema.js';

export type AppDb = BetterSQLite3Database<typeof schema>;

export interface DatabaseContext {
  sqlite: Database.Database;
  db: AppDb;
}

const SCHEMA_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS skills (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  parent_id INTEGER,
  source TEXT NOT NULL,
  domain_tag TEXT NOT NULL,
  base_hours REAL NOT NULL DEFAULT 4
);

CREATE TABLE IF NOT EXISTS prerequisite_edges (
  skill_id INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  prerequisite_skill_id INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  PRIMARY KEY (skill_id, prerequisite_skill_id)
);

CREATE TABLE IF NOT EXISTS transfer_bridges (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  from_skill_id INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  to_skill_id INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  transfer_type TEXT NOT NULL,
  credit REAL NOT NULL,
  bridge_summary TEXT NOT NULL,
  dart_snippet TEXT NOT NULL,
  kotlin_snippet TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS profiles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  primary_stack TEXT NOT NULL,
  active_goal_id TEXT NOT NULL,
  simulate_ai_failure INTEGER NOT NULL DEFAULT 0,
  last_adaptation_diff_json TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS profile_skills (
  profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  skill_id INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  proficiency INTEGER NOT NULL,
  years_experience REAL NOT NULL DEFAULT 0,
  PRIMARY KEY (profile_id, skill_id)
);

CREATE TABLE IF NOT EXISTS goals (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  target_stack TEXT NOT NULL,
  description TEXT NOT NULL,
  is_preset INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS goal_skills (
  goal_id TEXT NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  skill_id INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  required_level INTEGER NOT NULL,
  priority_weight REAL NOT NULL DEFAULT 1,
  is_custom_added INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (goal_id, skill_id)
);

CREATE TABLE IF NOT EXISTS roadmap_steps (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  goal_id TEXT NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  skill_id INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  wave INTEGER NOT NULL,
  order_index INTEGER NOT NULL,
  status TEXT NOT NULL,
  classification TEXT NOT NULL,
  raw_gap REAL NOT NULL,
  transfer_credit REAL NOT NULL,
  effective_gap REAL NOT NULL,
  estimated_hours REAL NOT NULL,
  hours_saved REAL NOT NULL,
  completed_at TEXT
);

CREATE TABLE IF NOT EXISTS mentor_cache (
  cache_key TEXT PRIMARY KEY,
  skill_id INTEGER NOT NULL,
  mode TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  source TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS mentor_interactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  skill_id INTEGER NOT NULL,
  mode TEXT NOT NULL,
  source TEXT NOT NULL,
  degraded INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
`;

export function createDatabase(databasePath: string): DatabaseContext {
  if (databasePath !== ':memory:') {
    const dir = path.dirname(path.resolve(databasePath));
    fs.mkdirSync(dir, { recursive: true });
  }
  const sqlite = new Database(databasePath);
  sqlite.exec(SCHEMA_SQL);
  const db = drizzle(sqlite, { schema });
  return { sqlite, db };
}
