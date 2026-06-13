import type {
  BaseResponse,
  GeneralSettings,
  UpdateGeneralSettingsRequest,
} from "@workspace/types";
import { apiClient } from "../lib/axios";

export const settingsService = {
  getGeneral: async (): Promise<GeneralSettings> => {
    const response = await apiClient.get<BaseResponse<GeneralSettings>>(
      "/settings/general"
    );
    return response.data.data;
  },
  updateGeneral: async (
    payload: UpdateGeneralSettingsRequest
  ): Promise<GeneralSettings> => {
    const response = await apiClient.patch<BaseResponse<GeneralSettings>>(
      "/settings/general",
      payload
    );
    return response.data.data;
  },
};
