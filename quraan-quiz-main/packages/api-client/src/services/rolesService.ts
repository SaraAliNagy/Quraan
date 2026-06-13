import type {
  ApiPaginatedResponse,
  BaseResponse,
  CreateRoleRequest,
  IamQueryParams,
  NormalizedPaginatedData,
  Role,
  UpdateRoleRequest,
} from "@workspace/types";
import { apiClient } from "../lib/axios";
import { normalizePaginatedResponse } from "../lib/pagination";

export const rolesService = {
  list: async (
    params?: IamQueryParams
  ): Promise<NormalizedPaginatedData<Role>> => {
    const response = await apiClient.get<ApiPaginatedResponse<Role>>("/roles", {
      params,
    });
    return normalizePaginatedResponse(response.data);
  },
  get: async (id: string): Promise<Role> => {
    const response = await apiClient.get<BaseResponse<Role>>(`/roles/${id}`);
    return response.data.data;
  },
  create: async (payload: CreateRoleRequest): Promise<Role> => {
    const response = await apiClient.post<BaseResponse<Role>>("/roles", payload);
    return response.data.data;
  },
  update: async (id: string, payload: UpdateRoleRequest): Promise<Role> => {
    const response = await apiClient.patch<BaseResponse<Role>>(
      `/roles/${id}`,
      payload
    );
    return response.data.data;
  },
  remove: async (id: string): Promise<Role> => {
    const response = await apiClient.delete<BaseResponse<Role>>(`/roles/${id}`);
    return response.data.data;
  },
};
