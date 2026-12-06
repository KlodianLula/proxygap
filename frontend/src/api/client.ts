import type {
  AdaptationDiff,
  ArchitectGoalResult,
  CreateCustomSkillBody,
  DeveloperProfile,
  GapAnalysisResult,
  LearningGoal,
  MentorResponse,
  PrerequisiteEdge,
  QuizQuestion,
  RoadmapResult,
  SkillNode,
  SwitchGoalBody,
  TransferBridge,
  TranslateResult,
  UpdateProfileSkillsBody,
} from '@proxygap/shared';

export const DEFAULT_PROFILE_ID = 'demo-dart-dev';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  const payload = (await res.json()) as T & { error?: { message?: string } };
  if (!res.ok) {
    throw new Error(payload?.error?.message ?? `Request failed (${res.status})`);
  }
  return payload;
}

export interface HealthStatus {
  ok: boolean;
  service: string;
  stack: string;
  aiConfigured: boolean;
  model: string;
}

export interface SkillsCatalog {
  skills: SkillNode[];
  edges: PrerequisiteEdge[];
  bridges: TransferBridge[];
}

export interface MutationSyncResponse {
  profile: DeveloperProfile;
  gapAnalysis: GapAnalysisResult;
  roadmap: RoadmapResult;
  diff: AdaptationDiff | null;
}

export interface QuizSubmitResponse extends MutationSyncResponse {
  score: number;
  total: number;
  results: Array<{
    questionId: string;
    skillId: number;
    skillName: string;
    correct: boolean;
    explanation: string;
  }>;
}

export const api = {
  getHealth(): Promise<HealthStatus> {
    return requestJson<HealthStatus>('/api/v1/health');
  },

  getSkillsCatalog(): Promise<SkillsCatalog> {
    return requestJson<SkillsCatalog>('/api/v1/skills');
  },

  createCustomSkill(body: CreateCustomSkillBody): Promise<{ skill: SkillNode }> {
    return requestJson<{ skill: SkillNode }>('/api/v1/skills', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  getProfile(profileId = DEFAULT_PROFILE_ID): Promise<{ profile: DeveloperProfile }> {
    return requestJson<{ profile: DeveloperProfile }>(`/api/v1/profiles/${profileId}`);
  },

  updateProfileSkills(
    profileId: string,
    body: UpdateProfileSkillsBody,
  ): Promise<MutationSyncResponse> {
    return requestJson<MutationSyncResponse>(`/api/v1/profiles/${profileId}/skills`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  },

  updateSettings(
    profileId: string,
    simulateAiFailure: boolean,
  ): Promise<{ profile: DeveloperProfile }> {
    return requestJson<{ profile: DeveloperProfile }>(`/api/v1/profiles/${profileId}/settings`, {
      method: 'PATCH',
      body: JSON.stringify({ simulateAiFailure }),
    });
  },

  getGoals(): Promise<{ goals: LearningGoal[] }> {
    return requestJson<{ goals: LearningGoal[] }>('/api/v1/goals');
  },

  updateGoal(profileId: string, body: SwitchGoalBody): Promise<MutationSyncResponse> {
    return requestJson<MutationSyncResponse>(`/api/v1/profiles/${profileId}/goal`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  getGapAnalysis(profileId = DEFAULT_PROFILE_ID): Promise<{ gapAnalysis: GapAnalysisResult }> {
    return requestJson<{ gapAnalysis: GapAnalysisResult }>(
      `/api/v1/profiles/${profileId}/gap-analysis`,
    );
  },

  getRoadmap(profileId = DEFAULT_PROFILE_ID): Promise<{ roadmap: RoadmapResult }> {
    return requestJson<{ roadmap: RoadmapResult }>(`/api/v1/profiles/${profileId}/roadmap`);
  },

  completeStep(profileId: string, stepId: string): Promise<MutationSyncResponse> {
    return requestJson<MutationSyncResponse>(
      `/api/v1/profiles/${profileId}/roadmap/steps/${encodeURIComponent(stepId)}/complete`,
      { method: 'POST', body: JSON.stringify({}) },
    );
  },

  resetProfile(profileId = DEFAULT_PROFILE_ID): Promise<{
    profile: DeveloperProfile;
    goals: LearningGoal[];
    gapAnalysis: GapAnalysisResult;
    roadmap: RoadmapResult;
  }> {
    return requestJson(`/api/v1/profiles/${profileId}/reset`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
  },

  mentorExplain(profileId: string, skillId: number, forceRefresh = false): Promise<MentorResponse> {
    return requestJson<MentorResponse>('/api/v1/mentor/explain', {
      method: 'POST',
      body: JSON.stringify({ profileId, skillId, forceRefresh }),
    });
  },

  mentorExercise(
    profileId: string,
    skillId: number,
    forceRefresh = false,
  ): Promise<MentorResponse> {
    return requestJson<MentorResponse>('/api/v1/mentor/exercise', {
      method: 'POST',
      body: JSON.stringify({ profileId, skillId, forceRefresh }),
    });
  },

  mentorReview(
    profileId: string,
    skillId: number,
    prompt: string,
    submission: string,
  ): Promise<MentorResponse> {
    return requestJson<MentorResponse>('/api/v1/mentor/review', {
      method: 'POST',
      body: JSON.stringify({ profileId, skillId, prompt, submission }),
    });
  },

  mentorCoach(profileId: string, question?: string): Promise<MentorResponse> {
    return requestJson<MentorResponse>('/api/v1/mentor/coach', {
      method: 'POST',
      body: JSON.stringify({ profileId, question }),
    });
  },

  translateDartToKotlin(profileId: string, dartCode: string): Promise<TranslateResult> {
    return requestJson<TranslateResult>('/api/v1/extensions/translate', {
      method: 'POST',
      body: JSON.stringify({ profileId, dartCode }),
    });
  },

  getQuiz(profileId = DEFAULT_PROFILE_ID): Promise<{ questions: QuizQuestion[] }> {
    return requestJson<{ questions: QuizQuestion[] }>(`/api/v1/extensions/quiz/${profileId}`);
  },

  submitQuiz(
    profileId: string,
    answers: Array<{ questionId: string; selectedIndex: number }>,
  ): Promise<QuizSubmitResponse> {
    return requestJson<QuizSubmitResponse>('/api/v1/extensions/quiz/submit', {
      method: 'POST',
      body: JSON.stringify({ profileId, answers }),
    });
  },

  architectGoal(
    profileId: string,
    projectBrief: string,
  ): Promise<
    MutationSyncResponse & {
      architectResult: ArchitectGoalResult;
      goals: LearningGoal[];
    }
  > {
    return requestJson('/api/v1/extensions/architect', {
      method: 'POST',
      body: JSON.stringify({ profileId, projectBrief }),
    });
  },
};
