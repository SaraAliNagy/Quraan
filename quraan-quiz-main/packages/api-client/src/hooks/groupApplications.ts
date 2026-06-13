import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { GroupApplicationQueryParams } from "@workspace/types";
import { groupApplicationsService } from "../services/groupApplicationsService";

const APPLICATIONS_KEY = ["group-owner-applications"];

export const useMyGroupOwnerApplications = (options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: [...APPLICATIONS_KEY, "mine"],
    queryFn: () => groupApplicationsService.listMine(),
    enabled: options?.enabled,
  });
};

export const useGroupOwnerApplications = (
  params?: GroupApplicationQueryParams,
  options?: { enabled?: boolean }
) => {
  return useQuery({
    queryKey: [...APPLICATIONS_KEY, params],
    queryFn: () => groupApplicationsService.list(params),
    enabled: options?.enabled,
  });
};

export const useApplyForGroupOwner = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: groupApplicationsService.apply,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: APPLICATIONS_KEY }),
  });
};

export const useApproveGroupOwnerApplication = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Parameters<typeof groupApplicationsService.approve>[1];
    }) => groupApplicationsService.approve(id, payload),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: APPLICATIONS_KEY }),
  });
};

export const useRejectGroupOwnerApplication = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Parameters<typeof groupApplicationsService.reject>[1];
    }) => groupApplicationsService.reject(id, payload),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: APPLICATIONS_KEY }),
  });
};
