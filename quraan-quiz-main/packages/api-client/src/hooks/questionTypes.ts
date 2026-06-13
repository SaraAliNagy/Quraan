import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { questionTypesService } from "../services/questionTypesService";

const QUESTION_TYPES_QUERY_KEY = ["question-bank", "question-types"];

export const useQuestionTypes = (
  params?: { page?: number; pageSize?: number; search?: string },
  options?: { enabled?: boolean }
) => {
  return useQuery({
    queryKey: [...QUESTION_TYPES_QUERY_KEY, params],
    queryFn: () => questionTypesService.list(params),
    enabled: options?.enabled,
  });
};

export const useCreateQuestionType = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: questionTypesService.create,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: QUESTION_TYPES_QUERY_KEY }),
  });
};

export const useUpdateQuestionType = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Parameters<typeof questionTypesService.update>[1];
    }) => questionTypesService.update(id, payload),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: QUESTION_TYPES_QUERY_KEY }),
  });
};

export const useDeleteQuestionType = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: questionTypesService.remove,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: QUESTION_TYPES_QUERY_KEY }),
  });
};
