import type {
  ApiPaginatedResponse,
  BaseResponse,
  Capability,
  IamQueryParams,
  NormalizedPaginatedData,
  UpdateCapabilityRequest,
} from "@workspace/types";
import { apiClient } from "../lib/axios";
import { normalizePaginatedResponse } from "../lib/pagination";

export const capabilitiesService = {
  list: async (
    params?: IamQueryParams
  ): Promise<NormalizedPaginatedData<Capability>> => {
    const response = await apiClient.get<ApiPaginatedResponse<Capability>>(
      "/capabilities",
      { params }
    );
    return normalizePaginatedResponse(response.data);
  },
  get: async (id: string): Promise<Capability> => {
    const response = await apiClient.get<BaseResponse<Capability>>(
      `/capabilities/${id}`
    );
    return response.data.data;
  },
  update: async (
    id: string,
    payload: UpdateCapabilityRequest
  ): Promise<Capability> => {
    const response = await apiClient.patch<BaseResponse<Capability>>(
      `/capabilities/${id}`,
      payload
    );
    return response.data.data;
  },
  remove: async (id: string): Promise<Capability> => {
    const response = await apiClient.delete<BaseResponse<Capability>>(
      `/capabilities/${id}`
    );
    return response.data.data;
  },
};
