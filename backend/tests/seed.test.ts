import { describe, expect, it } from 'vitest';
import { createDatabase } from '../src/db/client.js';
import { DEMO_PROFILE_ID, seedDatabase } from '../src/db/seed.js';
import { loadDomainCatalog, getProfileRecord, getRoadmap } from '../src/services/roadmap-service.js';

describe('seedDatabase', () => {
  it('loads all 100 skills.json nodes plus granular Kotlin skills idempotently', () => {
    const { db, sqlite } = createDatabase(':memory:');
    try {
      seedDatabase(db);
      seedDatabase(db); // idempotent second call

      const catalog = loadDomainCatalog(db);
      const taxonomyCount = catalog.skillsList.filter((s) => s.source === 'taxonomy').length;
      const granularCount = catalog.skillsList.filter((s) => s.source === 'granular').length;

      expect(taxonomyCount).toBe(100);
      expect(granularCount).toBe(7);
      expect(catalog.bridges.length).toBeGreaterThanOrEqual(8);

      const profile = getProfileRecord(db, DEMO_PROFILE_ID);
      expect(profile).not.toBeNull();
      expect(profile?.primaryStack).toBe('Dart');
      expect(profile?.skills.some((s) => s.skillId === 186 && s.proficiency === 4)).toBe(true);

      const roadmap = getRoadmap(db, DEMO_PROFILE_ID);
      expect(roadmap).not.toBeNull();
      expect(roadmap!.steps.length).toBeGreaterThan(0);
    } finally {
      sqlite.close();
    }
  });
});
