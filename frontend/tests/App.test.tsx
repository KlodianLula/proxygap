import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App.tsx';
import { api } from '../src/api/client.ts';

vi.mock('../src/api/client.ts', async () => {
  const actual = await vi.importActual<typeof import('../src/api/client.ts')>(
    '../src/api/client.ts',
  );
  return {
    ...actual,
    api: {
      ...actual.api,
      getHealth: vi.fn(),
      getSkillsCatalog: vi.fn(),
      getProfile: vi.fn(),
      getGoals: vi.fn(),
      getGapAnalysis: vi.fn(),
      getRoadmap: vi.fn(),
      completeStep: vi.fn(),
      updateGoal: vi.fn(),
      updateProfileSkills: vi.fn(),
      mentorExplain: vi.fn(),
      updateSettings: vi.fn(),
      translateDartToKotlin: vi.fn(),
      architectGoal: vi.fn(),
      getQuiz: vi.fn(),
    },
  };
});

const baseProfile = {
  id: 'demo-dart-dev',
  name: 'Alex (Dart & Flutter Developer)',
  primaryStack: 'Dart',
  activeGoalId: 'goal-kotlin-dev',
  simulateAiFailure: false,
  skills: [
    {
      skillId: 186,
      skillName: 'Dart',
      parentId: null,
      source: 'taxonomy' as const,
      proficiency: 4,
      yearsExperience: 3.5,
    },
  ],
};

const baseGoal = {
  id: 'goal-kotlin-dev',
  slug: 'kotlin-developer',
  title: 'Kotlin Developer (Core & Backend)',
  targetStack: 'Kotlin',
  description: 'Dart to Kotlin',
  isPreset: true,
  skills: [
    {
      skillId: 5001,
      skillName: 'Kotlin Null Safety & Type System',
      parentId: 124,
      source: 'granular' as const,
      requiredLevel: 3,
      priorityWeight: 1.5,
      isCustomAdded: false,
    },
  ],
};

const androidGoal = {
  id: 'goal-kotlin-android',
  slug: 'kotlin-android-developer',
  title: 'Kotlin Android Developer',
  targetStack: 'Kotlin / Android',
  description: 'Android',
  isPreset: true,
  skills: baseGoal.skills,
};

const baseGap = {
  profileId: 'demo-dart-dev',
  goalId: 'goal-kotlin-dev',
  goalTitle: 'Kotlin Developer (Core & Backend)',
  targetStack: 'Kotlin',
  readinessPercent: 35,
  totalRequiredSkills: 1,
  coveredCount: 0,
  transferableCount: 1,
  netNewCount: 0,
  totalEstimatedHours: 2,
  totalHoursSaved: 2,
  items: [
    {
      skillId: 5001,
      skillName: 'Kotlin Null Safety & Type System',
      categoryName: 'Kotlin',
      source: 'granular' as const,
      isCustomAdded: false,
      currentLevel: 0,
      requiredLevel: 3,
      rawGap: 3,
      transferCredit: 0.6,
      effectiveGap: 2.4,
      classification: 'direct_transfer' as const,
      estimatedHours: 2,
      hoursSaved: 2,
      matchedFromSkillName: 'Dart',
      bridgeSummary: 'Dart null safety maps directly to Kotlin.',
      dartSnippet: 'final String? x = name ?? "Guest";',
      kotlinSnippet: 'val x: String? = name ?: "Guest"',
    },
  ],
};

const baseRoadmap = {
  profileId: 'demo-dart-dev',
  goalId: 'goal-kotlin-dev',
  goalTitle: 'Kotlin Developer (Core & Backend)',
  targetStack: 'Kotlin',
  readinessPercent: 35,
  completedCount: 0,
  totalActionableCount: 1,
  upNext: {
    id: 'demo-dart-dev:goal-kotlin-dev:5001',
    skillId: 5001,
    skillName: 'Kotlin Null Safety & Type System',
    categoryName: 'Kotlin',
    wave: 1,
    orderIndex: 0,
    status: 'ready' as const,
    classification: 'direct_transfer' as const,
    rawGap: 3,
    transferCredit: 0.6,
    effectiveGap: 2.4,
    estimatedHours: 2,
    hoursSaved: 2,
    prerequisiteSkillIds: [],
    prerequisiteNames: [],
    matchedFromSkillName: 'Dart',
    bridgeSummary: 'Dart null safety maps directly to Kotlin.',
    completedAt: null,
  },
  steps: [
    {
      id: 'demo-dart-dev:goal-kotlin-dev:5001',
      skillId: 5001,
      skillName: 'Kotlin Null Safety & Type System',
      categoryName: 'Kotlin',
      wave: 1,
      orderIndex: 0,
      status: 'ready' as const,
      classification: 'direct_transfer' as const,
      rawGap: 3,
      transferCredit: 0.6,
      effectiveGap: 2.4,
      estimatedHours: 2,
      hoursSaved: 2,
      prerequisiteSkillIds: [],
      prerequisiteNames: [],
      matchedFromSkillName: 'Dart',
      bridgeSummary: 'Dart null safety maps directly to Kotlin.',
      completedAt: null,
    },
  ],
  lastAdaptationDiff: {
    preservedCompleted: [],
    added: ['Kotlin Null Safety & Type System'],
    removed: [],
    unlocked: [],
    reordered: [],
    summary: 'Initial Dart -> Kotlin roadmap: added Kotlin Null Safety & Type System.',
    timestamp: '2026-12-06T09:00:00Z',
  },
};

describe('ProxyGap React App', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    HTMLDialogElement.prototype.showModal = vi.fn();
    HTMLDialogElement.prototype.close = vi.fn();

    vi.mocked(api.getHealth).mockResolvedValue({
      ok: true,
      service: 'proxygap-api',
      stack: 'TypeScript (Node.js)',
      aiConfigured: false,
      model: 'gemini-3.8-flash',
    });
    vi.mocked(api.getSkillsCatalog).mockResolvedValue({
      skills: [
        { id: 186, name: 'Dart', parentId: null, source: 'taxonomy', domainTag: 'language', baseHours: 4 },
        { id: 80, name: 'Spring Boot', parentId: 56, source: 'taxonomy', domainTag: 'engineering', baseHours: 4 },
        { id: 110, name: 'Android', parentId: null, source: 'taxonomy', domainTag: 'mobile', baseHours: 6 },
        { id: 124, name: 'Kotlin', parentId: 110, source: 'taxonomy', domainTag: 'language', baseHours: 4 },
      ],
      edges: [{ skillId: 110, prerequisiteSkillId: 124 }],
      bridges: [],
    });
    vi.mocked(api.getProfile).mockResolvedValue({ profile: baseProfile });
    vi.mocked(api.getGoals).mockResolvedValue({ goals: [baseGoal, androidGoal] });
    vi.mocked(api.getGapAnalysis).mockResolvedValue({ gapAnalysis: baseGap });
    vi.mocked(api.getRoadmap).mockResolvedValue({ roadmap: baseRoadmap });
    vi.mocked(api.getQuiz).mockResolvedValue({ questions: [] });
  });

  it('renders hero command center, completes a step, and switches goals with AdaptationDiff', async () => {
    vi.mocked(api.completeStep).mockResolvedValue({
      profile: baseProfile,
      gapAnalysis: { ...baseGap, readinessPercent: 100 },
      roadmap: {
        ...baseRoadmap,
        readinessPercent: 100,
        completedCount: 1,
        upNext: null,
        steps: [{ ...baseRoadmap.steps[0], status: 'completed' }],
        lastAdaptationDiff: {
          ...baseRoadmap.lastAdaptationDiff,
          summary: 'Completed Kotlin Null Safety & Type System.',
        },
      },
      diff: {
        ...baseRoadmap.lastAdaptationDiff,
        summary: 'Completed Kotlin Null Safety & Type System.',
      },
    });

    vi.mocked(api.updateGoal).mockResolvedValue({
      profile: { ...baseProfile, activeGoalId: 'goal-kotlin-android' },
      gapAnalysis: { ...baseGap, goalId: 'goal-kotlin-android', goalTitle: androidGoal.title },
      roadmap: {
        ...baseRoadmap,
        goalId: 'goal-kotlin-android',
        goalTitle: androidGoal.title,
        lastAdaptationDiff: {
          ...baseRoadmap.lastAdaptationDiff,
          preservedCompleted: ['Kotlin Null Safety & Type System'],
          summary: 'Goal switched to Kotlin Android Developer: preserved 1 completed.',
        },
      },
      diff: {
        ...baseRoadmap.lastAdaptationDiff,
        preservedCompleted: ['Kotlin Null Safety & Type System'],
        summary: 'Goal switched to Kotlin Android Developer: preserved 1 completed.',
      },
    });

    render(<App />);

    expect(await screen.findByText('35%')).toBeInTheDocument();
    // Up Next quick diff auto-expanded shows Dart vs Kotlin code
    expect(screen.getByText(/val x: String\? = name \?: "Guest"/i)).toBeInTheDocument();

    // Mark step complete
    fireEvent.click(screen.getByRole('button', { name: /Mark Complete/i }));
    await waitFor(() => expect(api.completeStep).toHaveBeenCalledTimes(1));
    expect(await screen.findByText('100%')).toBeInTheDocument();

    // Switch goal from top bar
    fireEvent.change(screen.getByLabelText(/Goal:/i), {
      target: { value: 'goal-kotlin-android' },
    });
    await waitFor(() =>
      expect(api.updateGoal).toHaveBeenCalledWith('demo-dart-dev', {
        goalId: 'goal-kotlin-android',
      }),
    );
    const matches = await screen.findAllByText(/preserved 1 completed/i);
    expect(matches.length).toBeGreaterThanOrEqual(1);

    // Generate AI Project Blueprint
    vi.mocked(api.architectGoal).mockResolvedValue({
      architectResult: {
        source: 'gemini',
        degraded: false,
        fallbackReason: null,
        goalTitle: 'Flutter -> Ktor + JWT',
        rationale: 'Maps Dart skills to Ktor & JWT.',
        selectedSkillCount: 5,
      },
      profile: baseProfile,
      goals: [baseGoal, androidGoal],
      gapAnalysis: baseGap,
      roadmap: baseRoadmap,
      diff: {
        ...baseRoadmap.lastAdaptationDiff,
        summary: 'AI Project Blueprint: Flutter -> Ktor + JWT.',
      },
    });
    fireEvent.click(screen.getByRole('button', { name: /Generate AI Roadmap/i }));
    expect(await screen.findByText(/Flutter -> Ktor \+ JWT:/i)).toBeInTheDocument();
  });

  it('supports Gap Matrix filtering/adding, Skill Profile level pills, Extensions graph, and Fallback AI Mentor', async () => {
    vi.mocked(api.mentorExplain).mockResolvedValue({
      mode: 'explain',
      skillId: 5001,
      skillName: 'Kotlin Null Safety & Type System',
      source: 'fallback',
      degraded: true,
      fallbackReason: 'GEMINI_API_KEY not set — fallback active',
      data: {
        title: 'Null Safety Bridge',
        mentalModelAnchor: 'Dart sound null safety maps directly to Kotlin.',
        dartComparison: 'Dart ?? becomes Kotlin ?:',
        kotlinExplanation: 'Use val and ?:',
        dartCode: 'final x = a ?? "b";',
        kotlinCode: 'val x = a ?: "b"',
        gotchas: ['Avoid !!'],
      },
    });
    vi.mocked(api.updateProfileSkills).mockResolvedValue({
      profile: {
        ...baseProfile,
        skills: [{ ...baseProfile.skills[0], proficiency: 3 }],
      },
      gapAnalysis: baseGap,
      roadmap: baseRoadmap,
      diff: null,
    });
    vi.mocked(api.translateDartToKotlin).mockResolvedValue({
      source: 'fallback',
      degraded: true,
      fallbackReason: 'Fallback translator',
      kotlinCode: 'val display = name ?: "Guest"',
      highlights: [
        { dartConstruct: '??', kotlinEquivalent: '?:', note: 'Elvis operator' },
      ],
    });

    render(<App />);
    await screen.findByText('35%');

    // Gap Analysis tab + filter pills
    fireEvent.click(screen.getByRole('button', { name: /Gap Analysis/i }));
    expect(await screen.findByText(/Dart → Kotlin Skill Gap Matrix/i)).toBeInTheDocument();
    const gapTable = screen.getByRole('table');
    fireEvent.click(screen.getByRole('button', { name: /Net-New \(0\)/i }));
    expect(within(gapTable).queryByText('Kotlin Null Safety & Type System')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /All \(1\)/i }));
    expect(within(gapTable).getByText('Kotlin Null Safety & Type System')).toBeInTheDocument();

    // Skill Profile tab + segmented level button
    fireEvent.click(screen.getByRole('button', { name: /Skill Profile/i }));
    expect(await screen.findByText(/Alex \(Dart & Flutter Developer\)/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /3·Adv/i }));
    await waitFor(() =>
      expect(api.updateProfileSkills).toHaveBeenCalledWith('demo-dart-dev', {
        skills: [{ skillId: 186, proficiency: 3, yearsExperience: 3.5 }],
      }),
    );

    // Extensions Lab tab + Translator + Graph perspective toggle
    fireEvent.click(screen.getByRole('button', { name: /Extensions Lab/i }));
    expect(await screen.findByText(/Interactive Dependency & Transfer Graph/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Raw skills\.json Taxonomy/i }));
    expect(
      await screen.findByText(/Why ProxyGap Never Uses skills\.json parent_id/i),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Translate to Kotlin/i }));
    expect(await screen.findByText(/val display = name \?: "Guest"/i)).toBeInTheDocument();

    // AI Mentor drawer
    fireEvent.click(screen.getByRole('button', { name: /AI Mentor/i }));
    await waitFor(() => {
      expect(screen.getByText(/Resilient Fallback Active/i)).toBeInTheDocument();
    });
  });
});
