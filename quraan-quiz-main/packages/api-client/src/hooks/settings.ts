import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { settingsService } from "../services/settingsService";

const GENERAL_SETTINGS_QUERY_KEY = ["settings", "general"];

export const useGeneralSettings = (options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: GENERAL_SETTINGS_QUERY_KEY,
    queryFn: () => settingsService.getGeneral(),
    enabled: options?.enabled,
  });
};

export const useUpdateGeneralSettings = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: settingsService.updateGeneral,
    onSuccess: (data) => {
      queryClient.setQueryData(GENERAL_SETTINGS_QUERY_KEY, data);
      queryClient.invalidateQueries({ queryKey: GENERAL_SETTINGS_QUERY_KEY });
    },
  });
};
