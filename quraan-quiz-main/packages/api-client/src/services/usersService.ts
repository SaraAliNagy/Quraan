import type {
  AdminResetPasswordRequest,
  ApiPaginatedResponse,
  BaseResponse,
  CreateUserRequest,
  IamQueryParams,
  IamUser,
  NormalizedPaginatedData,
  UpdateUserRequest,
} from "@workspace/types";
import { apiClient } from "../lib/axios";
import { normalizePaginatedResponse } from "../lib/pagination";

export const usersService = {
  list: async (
    params?: IamQueryParams
  ): Promise<NormalizedPaginatedData<IamUser>> => {
    const response = await apiClient.get<ApiPaginatedResponse<IamUser>>(
      "/users",
      { params }
    );
    return normalizePaginatedResponse(response.data);
  },
  get: async (id: string): Promise<IamUser> => {
    const response = await apiClient.get<BaseResponse<IamUser>>(`/users/${id}`);
    return response.data.data;
  },
  create: async (payload: CreateUserRequest): Promise<IamUser> => {
    const response = await apiClient.post<BaseResponse<IamUser>>(
      "/users",
      payload
    );
    return response.data.data;
  },
  update: async (id: string, payload: UpdateUserRequest): Promise<IamUser> => {
    const response = await apiClient.patch<BaseResponse<IamUser>>(
      `/users/${id}`,
      payload
    );
    return response.data.data;
  },
  remove: async (id: string): Promise<IamUser> => {
    const response = await apiClient.delete<BaseResponse<IamUser>>(`/users/${id}`);
    return response.data.data;
  },
  restore: async (id: string): Promise<IamUser> => {
    const response = await apiClient.post<BaseResponse<IamUser>>(
      `/users/${id}/restore`
    );
    return response.data.data;
  },
  resetPassword: async (id: string, payload: AdminResetPasswordRequest): Promise<void> => {
    await apiClient.patch(`/users/${id}/reset-password`, payload);
  },
};
