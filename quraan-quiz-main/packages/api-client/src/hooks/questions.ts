import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { questionsService } from "../services/questionsService";

const QUESTIONS_QUERY_KEY = ["question-bank", "questions"];

export const useQuestions = (
  params?: {
    page?: number;
    pageSize?: number;
    search?: string;
    serialNumber?: number;
    level?: "easy" | "medium" | "hard";
    format?: "yes_no" | "single_choice" | "multi_choice";
    questionTypeId?: string;
    part?: number;
    hizb?: number;
    quarter?: number;
    surahNumber?: number;
    deletedState?: "active" | "deleted" | "all";
  },
  options?: { enabled?: boolean }
) => {
  return useQuery({
    queryKey: [...QUESTIONS_QUERY_KEY, params],
    queryFn: () => questionsService.list(params),
    enabled: options?.enabled,
  });
};

export const useCreateQuestion = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: questionsService.create,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: QUESTIONS_QUERY_KEY }),
  });
};

export const useUpdateQuestion = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Parameters<typeof questionsService.update>[1];
    }) => questionsService.update(id, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: QUESTIONS_QUERY_KEY }),
  });
};

export const useDeleteQuestion = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: questionsService.remove,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: QUESTIONS_QUERY_KEY }),
  });
};

export const useRestoreQuestion = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: questionsService.restore,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: QUESTIONS_QUERY_KEY }),
  });
};

export const useBulkImportQuestions = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: questionsService.bulkImport,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: QUESTIONS_QUERY_KEY }),
  });
};
