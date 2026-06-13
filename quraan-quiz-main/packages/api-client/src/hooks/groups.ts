import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type {
  GroupQueryParams,
  GroupSubmissionsQueryParams,
} from "@workspace/types";
import { groupsService } from "../services/groupsService";

const GROUPS_KEY = ["groups"];
const groupKey = (id: string) => [...GROUPS_KEY, id];
const ADMIN_GROUPS_KEY = [...GROUPS_KEY, "admin"];

// ── Admin (IAM workspace) ────────────────────────────────────────────

export const useAdminGroups = (
  params?: GroupQueryParams,
  options?: { enabled?: boolean }
) => {
  return useQuery({
    queryKey: [...ADMIN_GROUPS_KEY, params],
    queryFn: () => groupsService.adminList(params),
    enabled: options?.enabled,
  });
};

export const useAdminDeleteGroup = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => groupsService.adminDelete(id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ADMIN_GROUPS_KEY }),
  });
};

// ── Owner: groups ────────────────────────────────────────────────────

export const useMyGroups = (
  params?: GroupQueryParams,
  options?: { enabled?: boolean }
) => {
  return useQuery({
    queryKey: [...GROUPS_KEY, "mine", params],
    queryFn: () => groupsService.listMine(params),
    enabled: options?.enabled,
  });
};

export const useGroup = (id: string, options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: groupKey(id),
    queryFn: () => groupsService.get(id),
    enabled: options?.enabled,
  });
};

export const useCreateGroup = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: groupsService.create,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: GROUPS_KEY }),
  });
};

export const useUpdateGroup = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Parameters<typeof groupsService.update>[1];
    }) => groupsService.update(id, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: GROUPS_KEY }),
  });
};

export const useDeleteGroup = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: groupsService.remove,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: GROUPS_KEY }),
  });
};

// ── Owner: members & requests ────────────────────────────────────────

export const useGroupMembers = (id: string, options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: [...groupKey(id), "members"],
    queryFn: () => groupsService.listMembers(id),
    enabled: options?.enabled,
  });
};

export const useGroupRequests = (id: string, options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: [...groupKey(id), "requests"],
    queryFn: () => groupsService.listRequests(id),
    enabled: options?.enabled,
  });
};

export const useGenerateGroupInvite = (id: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => groupsService.generateInvite(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: groupKey(id) }),
  });
};

export const useAddGroupMember = (id: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: Parameters<typeof groupsService.addMember>[1]) =>
      groupsService.addMember(id, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: groupKey(id) }),
  });
};

export const useRemoveGroupMember = (id: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => groupsService.removeMember(id, userId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: groupKey(id) }),
  });
};

export const useAcceptGroupRequest = (id: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (membershipId: string) =>
      groupsService.acceptRequest(id, membershipId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: groupKey(id) }),
  });
};

export const useRejectGroupRequest = (id: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (membershipId: string) =>
      groupsService.rejectRequest(id, membershipId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: groupKey(id) }),
  });
};

// ── Owner: scoped dashboard ──────────────────────────────────────────

export const useGroupDashboardOverview = (options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: [...GROUPS_KEY, "dashboard", "overview"],
    queryFn: () => groupsService.dashboardOverview(),
    enabled: options?.enabled,
  });
};

export const useGroupDashboardSubmissions = (
  params?: GroupSubmissionsQueryParams,
  options?: { enabled?: boolean }
) => {
  return useQuery({
    queryKey: [...GROUPS_KEY, "dashboard", "submissions", params],
    queryFn: () => groupsService.dashboardSubmissions(params),
    enabled: options?.enabled,
  });
};

export const useGroupMemberInsights = (
  groupId: string,
  userId: string | null,
  options?: { enabled?: boolean }
) => {
  return useQuery({
    queryKey: [...groupKey(groupId), "members", userId, "insights"],
    queryFn: () => groupsService.memberInsights(groupId, userId as string),
    enabled: options?.enabled && !!userId,
  });
};

// ── End user: discover / join / leave ────────────────────────────────

export const useDiscoverGroups = (
  params?: GroupQueryParams,
  options?: { enabled?: boolean }
) => {
  return useQuery({
    queryKey: [...GROUPS_KEY, "discover", params],
    queryFn: () => groupsService.discover(params),
    enabled: options?.enabled,
  });
};

export const useMyMemberships = (options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: [...GROUPS_KEY, "memberships", "mine"],
    queryFn: () => groupsService.myMemberships(),
    enabled: options?.enabled,
  });
};

export const useJoinedGroupStats = (
  groupId: string,
  options?: { enabled?: boolean }
) => {
  return useQuery({
    queryKey: [...groupKey(groupId), "stats"],
    queryFn: () => groupsService.stats(groupId),
    enabled: options?.enabled,
  });
};

export const useJoinGroup = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => groupsService.join(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: GROUPS_KEY }),
  });
};

export const useInvitePreview = (
  code: string,
  options?: { enabled?: boolean }
) => {
  return useQuery({
    queryKey: [...GROUPS_KEY, "invite", code],
    queryFn: () => groupsService.invitePreview(code),
    enabled: options?.enabled,
    retry: false,
  });
};

export const useJoinByInvite = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (code: string) => groupsService.joinByInvite(code),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: GROUPS_KEY }),
  });
};

export const useLeaveGroup = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => groupsService.leave(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: GROUPS_KEY }),
  });
};
