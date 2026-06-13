import type {
  ApiPaginatedResponse,
  BaseResponse,
  BulkImportQuestionsRequest,
  BulkImportQuestionsResult,
  CreateQuestionRequest,
  NormalizedPaginatedData,
  Question,
  QuestionQueryParams,
  UpdateQuestionRequest,
} from "@workspace/types";
import { apiClient } from "../lib/axios";
import { normalizePaginatedResponse } from "../lib/pagination";

export const questionsService = {
  list: async (
    params?: QuestionQueryParams
  ): Promise<NormalizedPaginatedData<Question>> => {
    const response = await apiClient.get<ApiPaginatedResponse<Question>>(
      "/questions",
      { params }
    );
    return normalizePaginatedResponse(response.data);
  },
  get: async (id: string): Promise<Question> => {
    const response = await apiClient.get<BaseResponse<Question>>(`/questions/${id}`);
    return response.data.data;
  },
  create: async (payload: CreateQuestionRequest): Promise<Question> => {
    const response = await apiClient.post<BaseResponse<Question>>(
      "/questions",
      payload
    );
    return response.data.data;
  },
  update: async (id: string, payload: UpdateQuestionRequest): Promise<Question> => {
    const response = await apiClient.patch<BaseResponse<Question>>(
      `/questions/${id}`,
      payload
    );
    return response.data.data;
  },
  remove: async (id: string): Promise<Question> => {
    const response = await apiClient.delete<BaseResponse<Question>>(`/questions/${id}`);
    return response.data.data;
  },
  restore: async (id: string): Promise<Question> => {
    const response = await apiClient.post<BaseResponse<Question>>(
      `/questions/${id}/restore`
    );
    return response.data.data;
  },
  exportCsv: async (params?: QuestionQueryParams): Promise<Blob> => {
    const response = await apiClient.get("/questions/export", {
      params,
      responseType: "blob",
    });
    return response.data as Blob;
  },
  bulkImport: async (
    payload: BulkImportQuestionsRequest
  ): Promise<BulkImportQuestionsResult> => {
    const response = await apiClient.post<BaseResponse<BulkImportQuestionsResult>>(
      "/questions/bulk-import",
      payload
    );
    return response.data.data;
  },
};
