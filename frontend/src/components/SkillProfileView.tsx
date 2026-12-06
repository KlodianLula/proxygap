import { useMemo, useState, type FormEvent } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import type { DeveloperProfile, SkillNode } from '@proxygap/shared';
import { SHORT_LEVEL_LABELS } from './StatusBadges.tsx';

interface Props {
  profile: DeveloperProfile;
  allSkills: SkillNode[];
  onUpsertSkill: (skillId: number, proficiency: number, yearsExperience: number) => Promise<void>;
  onRemoveSkill: (skillId: number) => Promise<void>;
  onCreateCustomSkill: (name: string, parentId: number | null) => Promise<void>;
}

const DOMAIN_FILTERS = ['all', 'language', 'mobile', 'engineering', 'devops', 'ai'] as const;

export function SkillProfileView({
  profile,
  allSkills,
  onUpsertSkill,
  onRemoveSkill,
  onCreateCustomSkill,
}: Props) {
  const [query, setQuery] = useState('');
  const [domainFilter, setDomainFilter] = useState<string>('all');
  const [customName, setCustomName] = useState('');
  const [customParentId, setCustomParentId] = useState<string>('124');
  const [creating, setCreating] = useState(false);

  const profileSkillIds = useMemo(
    () => new Set(profile.skills.map((s) => s.skillId)),
    [profile.skills],
  );

  const filteredCatalog = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allSkills
      .filter((s) => !profileSkillIds.has(s.id))
      .filter((s) => (domainFilter === 'all' ? true : s.domainTag.includes(domainFilter)))
      .filter((s) => (q === '' ? true : s.name.toLowerCase().includes(q)))
      .slice(0, 24);
  }, [allSkills, profileSkillIds, domainFilter, query]);

  async function handleCreateCustom(e: FormEvent) {
    e.preventDefault();
    const trimmed = customName.trim();
    if (trimmed.length < 2) return;
    setCreating(true);
    try {
      await onCreateCustomSkill(trimmed, customParentId ? Number(customParentId) : null);
      setCustomName('');
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Developer's Active Skill Profile with Tactile 1-4 Pill Controls */}
      <section
        aria-labelledby="profile-skills-heading"
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 id="profile-skills-heading" className="text-lg font-bold text-slate-900">
              {profile.name}
            </h2>
            <p className="text-sm text-slate-600">
              Primary Stack:{' '}
              <span className="rounded-md bg-sky-50 px-2 py-0.5 font-semibold text-sky-800">
                {profile.primaryStack}
              </span>{' '}
              · {profile.skills.length} tracked skills
            </p>
          </div>
          <span className="text-xs text-slate-500">1 = Beginner · 4 = Expert</span>
        </div>

        <ul className="space-y-2.5">
          {profile.skills.map((skill) => (
            <li
              key={skill.skillId}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900">{skill.skillName}</span>
                  <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                    {skill.source}
                  </span>
                </div>
                <div className="text-xs text-slate-500">{skill.yearsExperience} yrs experience</div>
              </div>

              <div className="flex items-center gap-2">
                <div
                  role="group"
                  aria-label={`Proficiency for ${skill.skillName}`}
                  className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5"
                >
                  {[1, 2, 3, 4].map((lvl) => {
                    const active = skill.proficiency === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onUpsertSkill(skill.skillId, lvl, skill.yearsExperience)}
                        className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {lvl}·{SHORT_LEVEL_LABELS[lvl]}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  aria-label={`Remove ${skill.skillName} from profile`}
                  onClick={() => onRemoveSkill(skill.skillId)}
                  className="rounded-lg border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Right: Add from skills.json + Create Custom Skill */}
      <div className="space-y-6 lg:col-span-5">
        <section
          aria-labelledby="add-from-graph-heading"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <h2 id="add-from-graph-heading" className="text-base font-bold text-slate-900">
            Add Skills from skills.json Graph
          </h2>
          <search className="mt-3 block space-y-2.5">
            <div>
              <label
                htmlFor="skill-catalog-search"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Search 100+ Skills
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="skill-catalog-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="e.g., Kotlin, Java, PostgreSQL, Docker..."
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Domain filter">
              {DOMAIN_FILTERS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={domainFilter === tag}
                  onClick={() => setDomainFilter(tag)}
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                    domainFilter === tag
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </search>

          <ul className="scroll-region mt-3 max-h-64 space-y-2 pr-1">
            {filteredCatalog.map((skill) => (
              <li
                key={skill.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <div className="min-w-0">
                  <span className="font-medium text-slate-900">{skill.name}</span>
                  <span className="ml-2 text-xs text-slate-500">({skill.domainTag})</span>
                </div>
                <button
                  type="button"
                  onClick={() => onUpsertSkill(skill.id, 2, 1)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add Lv 2
                </button>
              </li>
            ))}
            {filteredCatalog.length === 0 && (
              <li className="py-4 text-center text-xs text-slate-500">
                No matching unadded skills found.
              </li>
            )}
          </ul>
        </section>

        <section
          aria-labelledby="custom-skill-heading"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <h2 id="custom-skill-heading" className="text-base font-bold text-slate-900">
            Create Additional Custom Skill
          </h2>
          <form onSubmit={handleCreateCustom} className="mt-3 space-y-3">
            <div>
              <label
                htmlFor="custom-skill-name"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Skill Name
              </label>
              <input
                id="custom-skill-name"
                type="text"
                required
                minLength={2}
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="e.g., Kotlin Multiplatform"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div>
              <label
                htmlFor="custom-skill-cat"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Category Group (Optional)
              </label>
              <select
                id="custom-skill-cat"
                value={customParentId}
                onChange={(e) => setCustomParentId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="124">Kotlin</option>
                <option value="186">Dart</option>
                <option value="110">Android</option>
                <option value="">None (Top-level)</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={creating}
              className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {creating ? 'Creating...' : 'Create Custom Skill'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
