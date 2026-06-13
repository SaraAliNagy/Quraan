import type {
  ApiPaginatedResponse,
  BaseResponse,
  CreateGroupOwnerApplicationRequest,
  GroupApplicationQueryParams,
  GroupOwnerApplication,
  NormalizedPaginatedData,
  ReviewGroupOwnerApplicationRequest,
} from "@workspace/types";
import { apiClient } from "../lib/axios";
import { normalizePaginatedResponse } from "../lib/pagination";

export const groupApplicationsService = {
  apply: async (
    payload: CreateGroupOwnerApplicationRequest
  ): Promise<GroupOwnerApplication> => {
    const response = await apiClient.post<BaseResponse<GroupOwnerApplication>>(
      "/group-owner-applications",
      payload
    );
    return response.data.data;
  },
  listMine: async (): Promise<GroupOwnerApplication[]> => {
    const response = await apiClient.get<BaseResponse<GroupOwnerApplication[]>>(
      "/group-owner-applications/mine"
    );
    return response.data.data;
  },
  list: async (
    params?: GroupApplicationQueryParams
  ): Promise<NormalizedPaginatedData<GroupOwnerApplication>> => {
    const response = await apiClient.get<
      ApiPaginatedResponse<GroupOwnerApplication>
    >("/group-owner-applications", { params });
    return normalizePaginatedResponse(response.data);
  },
  approve: async (
    id: string,
    payload: ReviewGroupOwnerApplicationRequest
  ): Promise<GroupOwnerApplication> => {
    const response = await apiClient.post<BaseResponse<GroupOwnerApplication>>(
      `/group-owner-applications/${id}/approve`,
      payload
    );
    return response.data.data;
  },
  reject: async (
    id: string,
    payload: ReviewGroupOwnerApplicationRequest
  ): Promise<GroupOwnerApplication> => {
    const response = await apiClient.post<BaseResponse<GroupOwnerApplication>>(
      `/group-owner-applications/${id}/reject`,
      payload
    );
    return response.data.data;
  },
};
