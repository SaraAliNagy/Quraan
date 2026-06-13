import type {
  AdminQuizAttemptQuery,
  ApiPaginatedResponse,
  BaseResponse,
  MyQuizAttemptQuery,
  NormalizedPaginatedData,
  PreviewQuestionCountRequest,
  PreviewQuestionCountResponse,
  QuizAttempt,
  QuizAttemptSummary,
  ResumeQuizAttemptResponse,
  SaveQuizAnswersRequest,
  StartQuizAttemptRequest,
  StartQuizAttemptResponse,
  SubmitWithAuthResponse,
  SubmitWithLoginRequest,
  SubmitWithRegistrationRequest,
  SubmittedQuizAttempt,
} from "@workspace/types";
import { apiClient } from "../lib/axios";
import { normalizePaginatedResponse } from "../lib/pagination";

const buildPreviewParams = (
  filters: PreviewQuestionCountRequest,
): Record<string, unknown> => {
  const params: Record<string, unknown> = {};
  if (filters.questionTypeIds?.length) {
    params.questionTypeIds = filters.questionTypeIds;
  }
  if (filters.levels?.length) {
    params.levels = filters.levels;
  }
  if (filters.parts?.length) {
    params.parts = filters.parts;
  }
  if (filters.hizbs?.length) {
    params.hizbs = filters.hizbs;
  }
  if (filters.quarters?.length) {
    params.quarters = filters.quarters;
  }
  if (filters.surahNumbers?.length) {
    params.surahNumbers = filters.surahNumbers;
  }
  return params;
};

export const quizAttemptsService = {
  previewCount: async (
    filters: PreviewQuestionCountRequest,
  ): Promise<PreviewQuestionCountResponse> => {
    const response = await apiClient.get<BaseResponse<PreviewQuestionCountResponse>>(
      "/quiz-attempts/preview-count",
      { params: buildPreviewParams(filters) },
    );
    return response.data.data;
  },

  start: async (
    payload: StartQuizAttemptRequest,
  ): Promise<StartQuizAttemptResponse> => {
    const response = await apiClient.post<BaseResponse<StartQuizAttemptResponse>>(
      "/quiz-attempts",
      payload,
    );
    return response.data.data;
  },

  resume: async (): Promise<ResumeQuizAttemptResponse> => {
    const response = await apiClient.get<BaseResponse<ResumeQuizAttemptResponse>>(
      "/quiz-attempts/resume",
    );
    return response.data.data;
  },

  get: async (id: string): Promise<QuizAttempt | SubmittedQuizAttempt> => {
    const response = await apiClient.get<BaseResponse<QuizAttempt | SubmittedQuizAttempt>>(
      `/quiz-attempts/${id}`,
    );
    return response.data.data;
  },

  saveAnswers: async (
    id: string,
    payload: SaveQuizAnswersRequest,
  ): Promise<QuizAttempt> => {
    const response = await apiClient.patch<BaseResponse<QuizAttempt>>(
      `/quiz-attempts/${id}/answers`,
      payload,
    );
    return response.data.data;
  },

  submit: async (
    id: string,
    payload: SaveQuizAnswersRequest,
  ): Promise<SubmittedQuizAttempt> => {
    const response = await apiClient.post<BaseResponse<SubmittedQuizAttempt>>(
      `/quiz-attempts/${id}/submit`,
      payload,
    );
    return response.data.data;
  },

  submitAnonymous: async (
    id: string,
    payload: SaveQuizAnswersRequest,
  ): Promise<SubmittedQuizAttempt> => {
    const response = await apiClient.post<BaseResponse<SubmittedQuizAttempt>>(
      `/quiz-attempts/${id}/submit-anonymous`,
      payload,
    );
    return response.data.data;
  },

  submitWithRegistration: async (
    id: string,
    payload: SubmitWithRegistrationRequest,
  ): Promise<SubmitWithAuthResponse> => {
    const response = await apiClient.post<BaseResponse<SubmitWithAuthResponse>>(
      `/quiz-attempts/${id}/submit-with-registration`,
      payload,
    );
    return response.data.data;
  },

  submitWithLogin: async (
    id: string,
    payload: SubmitWithLoginRequest,
  ): Promise<SubmitWithAuthResponse> => {
    const response = await apiClient.post<BaseResponse<SubmitWithAuthResponse>>(
      `/quiz-attempts/${id}/submit-with-login`,
      payload,
    );
    return response.data.data;
  },

  abandon: async (id: string): Promise<void> => {
    await apiClient.delete<BaseResponse<null>>(`/quiz-attempts/${id}`);
  },

  listMine: async (
    params?: MyQuizAttemptQuery,
  ): Promise<NormalizedPaginatedData<QuizAttemptSummary>> => {
    const response = await apiClient.get<ApiPaginatedResponse<QuizAttemptSummary>>(
      "/quiz-attempts/mine",
      { params },
    );
    return normalizePaginatedResponse(response.data);
  },

  getMine: async (id: string): Promise<SubmittedQuizAttempt> => {
    const response = await apiClient.get<BaseResponse<SubmittedQuizAttempt>>(
      `/quiz-attempts/mine/${id}`,
    );
    return response.data.data;
  },

  listAdmin: async (
    params?: AdminQuizAttemptQuery,
  ): Promise<NormalizedPaginatedData<QuizAttemptSummary>> => {
    const response = await apiClient.get<ApiPaginatedResponse<QuizAttemptSummary>>(
      "/quiz-attempts/admin",
      { params },
    );
    return normalizePaginatedResponse(response.data);
  },

  getAdmin: async (id: string): Promise<SubmittedQuizAttempt> => {
    const response = await apiClient.get<BaseResponse<SubmittedQuizAttempt>>(
      `/quiz-attempts/admin/${id}`,
    );
    return response.data.data;
  },
};
