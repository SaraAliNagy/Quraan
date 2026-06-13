import type {
  ApiPaginatedResponse,
  BaseResponse,
  CreateQuestionTypeRequest,
  NormalizedPaginatedData,
  QuestionType,
  QuestionTypeQueryParams,
  UpdateQuestionTypeRequest,
} from "@workspace/types";
import { apiClient } from "../lib/axios";
import { normalizePaginatedResponse } from "../lib/pagination";

export const questionTypesService = {
  list: async (
    params?: QuestionTypeQueryParams
  ): Promise<NormalizedPaginatedData<QuestionType>> => {
    const response = await apiClient.get<ApiPaginatedResponse<QuestionType>>(
      "/question-types",
      { params }
    );
    return normalizePaginatedResponse(response.data);
  },
  get: async (id: string): Promise<QuestionType> => {
    const response = await apiClient.get<BaseResponse<QuestionType>>(
      `/question-types/${id}`
    );
    return response.data.data;
  },
  create: async (payload: CreateQuestionTypeRequest): Promise<QuestionType> => {
    const response = await apiClient.post<BaseResponse<QuestionType>>(
      "/question-types",
      payload
    );
    return response.data.data;
  },
  update: async (
    id: string,
    payload: UpdateQuestionTypeRequest
  ): Promise<QuestionType> => {
    const response = await apiClient.patch<BaseResponse<QuestionType>>(
      `/question-types/${id}`,
      payload
    );
    return response.data.data;
  },
  remove: async (id: string): Promise<QuestionType> => {
    const response = await apiClient.delete<BaseResponse<QuestionType>>(
      `/question-types/${id}`
    );
    return response.data.data;
  },
};
