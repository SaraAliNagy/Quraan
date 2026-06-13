import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { capabilitiesService } from "../services/capabilitiesService";

const CAPABILITIES_QUERY_KEY = ["iam", "capabilities"];

export const useCapabilities = (params?: {
  page?: number;
  pageSize?: number;
  search?: string;
}, options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: [...CAPABILITIES_QUERY_KEY, params],
    queryFn: () => capabilitiesService.list(params),
    enabled: options?.enabled,
  });
};

export const useUpdateCapability = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Parameters<typeof capabilitiesService.update>[1];
    }) => capabilitiesService.update(id, payload),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: CAPABILITIES_QUERY_KEY }),
  });
};

export const useDeleteCapability = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: capabilitiesService.remove,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: CAPABILITIES_QUERY_KEY }),
  });
};
