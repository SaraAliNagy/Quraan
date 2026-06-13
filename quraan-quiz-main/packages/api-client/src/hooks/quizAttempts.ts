import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AdminQuizAttemptQuery,
  MyQuizAttemptQuery,
  PreviewQuestionCountRequest,
  SaveQuizAnswersRequest,
  StartQuizAttemptRequest,
  SubmitWithLoginRequest,
  SubmitWithRegistrationRequest,
} from "@workspace/types";
import { quizAttemptsService } from "../services/quizAttemptsService";

const PREVIEW_KEY = (filters: PreviewQuestionCountRequest) =>
  ["quiz-attempts", "preview-count", filters] as const;
const RESUME_KEY = ["quiz-attempts", "resume"] as const;
const ATTEMPT_KEY = (id: string) => ["quiz-attempts", "by-id", id] as const;
const MINE_LIST_KEY = (params?: MyQuizAttemptQuery) =>
  ["quiz-attempts", "mine", params ?? {}] as const;
const MINE_DETAIL_KEY = (id: string) =>
  ["quiz-attempts", "mine", "by-id", id] as const;
const ADMIN_LIST_KEY = (params?: AdminQuizAttemptQuery) =>
  ["quiz-attempts", "admin", params ?? {}] as const;
const ADMIN_DETAIL_KEY = (id: string) =>
  ["quiz-attempts", "admin", "by-id", id] as const;

export const usePreviewQuestionCount = (
  filters: PreviewQuestionCountRequest,
  options?: { enabled?: boolean },
) => {
  return useQuery({
    queryKey: PREVIEW_KEY(filters),
    queryFn: () => quizAttemptsService.previewCount(filters),
    enabled: options?.enabled,
    staleTime: 30_000,
  });
};

export const useResumeQuizAttempt = (options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: RESUME_KEY,
    queryFn: () => quizAttemptsService.resume(),
    enabled: options?.enabled,
    staleTime: 0,
  });
};

export const useQuizAttempt = (id: string | null, options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: ATTEMPT_KEY(id ?? ""),
    queryFn: () => quizAttemptsService.get(id as string),
    enabled: Boolean(id) && options?.enabled !== false,
  });
};

export const useStartQuizAttempt = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: StartQuizAttemptRequest) =>
      quizAttemptsService.start(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: RESUME_KEY });
    },
  });
};

export const useSaveQuizAnswers = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: SaveQuizAnswersRequest;
    }) => quizAttemptsService.saveAnswers(id, payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ATTEMPT_KEY(variables.id) });
    },
  });
};

export const useSubmitAnonymousQuizAttempt = () => {
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: SaveQuizAnswersRequest;
    }) => quizAttemptsService.submitAnonymous(id, payload),
  });
};

export const useSubmitQuizAttempt = () => {
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: SaveQuizAnswersRequest;
    }) => quizAttemptsService.submit(id, payload),
    // Intentionally no invalidation: the take-quiz page navigates to the result
    // page on success, and the result page mounts fresh queries. Invalidating
    // here would refire the still-mounted in-progress query — and for the guest
    // flow (submitWithRegistration / submitWithLogin) it races with applySession,
    // sending the refetch out before the new bearer token is installed and
    // tripping the ownership check on the server.
  });
};

export const useSubmitWithRegistration = () => {
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: SubmitWithRegistrationRequest;
    }) => quizAttemptsService.submitWithRegistration(id, payload),
  });
};

export const useSubmitWithLogin = () => {
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: SubmitWithLoginRequest;
    }) => quizAttemptsService.submitWithLogin(id, payload),
  });
};

export const useAbandonQuizAttempt = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => quizAttemptsService.abandon(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: RESUME_KEY });
    },
  });
};

export const useMyQuizAttempts = (
  params?: MyQuizAttemptQuery,
  options?: { enabled?: boolean },
) => {
  return useQuery({
    queryKey: MINE_LIST_KEY(params),
    queryFn: () => quizAttemptsService.listMine(params),
    enabled: options?.enabled,
  });
};

export const useMyQuizAttempt = (id: string | null, options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: MINE_DETAIL_KEY(id ?? ""),
    queryFn: () => quizAttemptsService.getMine(id as string),
    enabled: Boolean(id) && options?.enabled !== false,
  });
};

export const useAdminQuizAttempts = (
  params?: AdminQuizAttemptQuery,
  options?: { enabled?: boolean },
) => {
  return useQuery({
    queryKey: ADMIN_LIST_KEY(params),
    queryFn: () => quizAttemptsService.listAdmin(params),
    enabled: options?.enabled,
  });
};

export const useAdminQuizAttempt = (id: string | null, options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: ADMIN_DETAIL_KEY(id ?? ""),
    queryFn: () => quizAttemptsService.getAdmin(id as string),
    enabled: Boolean(id) && options?.enabled !== false,
  });
};
