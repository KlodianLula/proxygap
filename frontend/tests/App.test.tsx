import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App.tsx';
import { api } from '../src/api/client.ts';

vi.mock('../src/api/client.ts', async () => {
  const actual = await vi.importActual<typeof import('../src/api/client.ts')>('../src/api/client.ts');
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
      mentorExplain: vi.fn(),
      updateSettings: vi.fn(),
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
      dartSnippet: 'String? x',
      kotlinSnippet: 'val x: String?',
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
    timestamp: '2026-12-04T15:00:00Z',
  },
};

describe('ProxyGap React App', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // jsdom does not implement HTMLDialogElement.showModal natively
    HTMLDialogElement.prototype.showModal = vi.fn();
    HTMLDialogElement.prototype.close = vi.fn();

    vi.mocked(api.getHealth).mockResolvedValue({
      ok: true,
      service: 'proxygap-api',
      stack: 'TypeScript (Node.js)',
      aiConfigured: false,
      model: 'gemini-2.5-flash',
    });
    vi.mocked(api.getSkillsCatalog).mockResolvedValue({
      skills: [
        { id: 186, name: 'Dart', parentId: null, source: 'taxonomy', domainTag: 'language', baseHours: 4 },
        { id: 80, name: 'Spring Boot', parentId: 56, source: 'taxonomy', domainTag: 'engineering', baseHours: 4 },
      ],
      edges: [],
      bridges: [],
    });
    vi.mocked(api.getProfile).mockResolvedValue({ profile: baseProfile });
    vi.mocked(api.getGoals).mockResolvedValue({ goals: [baseGoal] });
    vi.mocked(api.getGapAnalysis).mockResolvedValue({ gapAnalysis: baseGap });
    vi.mocked(api.getRoadmap).mockResolvedValue({ roadmap: baseRoadmap });
    vi.mocked(api.getQuiz).mockResolvedValue({ questions: [] });
  });

  it('renders dashboard readiness, navigates to gap analysis, and opens fallback AI mentor', async () => {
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

    render(<App />);

    expect(await screen.findByText('35%')).toBeInTheDocument();
    expect(screen.getByText('2h')).toBeInTheDocument();
    expect(screen.getByText(/Initial Dart -> Kotlin roadmap/i)).toBeInTheDocument();

    // Navigate to Gap Analysis tab
    fireEvent.click(screen.getByRole('button', { name: /Gap Analysis/i }));
    expect(await screen.findByText(/Dart → Kotlin Skill Gap Matrix/i)).toBeInTheDocument();

    // Open AI Mentor and verify fallback badge
    fireEvent.click(screen.getByRole('button', { name: /AI Mentor/i }));
    await waitFor(() => {
      expect(screen.getByText(/Resilient Fallback Active/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/Dart sound null safety maps directly to Kotlin/i)).toBeInTheDocument();
  });
});
