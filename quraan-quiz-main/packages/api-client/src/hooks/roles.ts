import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { rolesService } from "../services/rolesService";

const ROLES_QUERY_KEY = ["iam", "roles"];

export const useRoles = (
  params?: { page?: number; pageSize?: number; search?: string },
  options?: { enabled?: boolean }
) => {
  return useQuery({
    queryKey: [...ROLES_QUERY_KEY, params],
    queryFn: () => rolesService.list(params),
    enabled: options?.enabled,
  });
};

export const useCreateRole = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: rolesService.create,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ROLES_QUERY_KEY }),
  });
};

export const useUpdateRole = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Parameters<typeof rolesService.update>[1];
    }) => rolesService.update(id, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ROLES_QUERY_KEY }),
  });
};

export const useDeleteRole = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: rolesService.remove,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ROLES_QUERY_KEY }),
  });
};
