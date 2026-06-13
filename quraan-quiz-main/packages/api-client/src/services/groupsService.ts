import type {
  AddGroupMemberRequest,
  AdminGroup,
  ApiPaginatedResponse,
  BaseResponse,
  CreateGroupRequest,
  DiscoverableGroup,
  Group,
  GroupDashboardOverview,
  GroupInvitePreview,
  GroupMemberInsights,
  GroupMembership,
  GroupQueryParams,
  GroupSubmissionSummary,
  GroupSubmissionsQueryParams,
  JoinedGroupStats,
  MyMembership,
  NormalizedPaginatedData,
  UpdateGroupRequest,
} from "@workspace/types";
import { apiClient } from "../lib/axios";
import { normalizePaginatedResponse } from "../lib/pagination";

export const groupsService = {
  // ── Admin (IAM workspace) ──────────────────────────────────────────
  adminList: async (
    params?: GroupQueryParams
  ): Promise<NormalizedPaginatedData<AdminGroup>> => {
    const response = await apiClient.get<ApiPaginatedResponse<AdminGroup>>(
      "/groups/admin",
      { params }
    );
    return normalizePaginatedResponse(response.data);
  },
  adminDelete: async (id: string): Promise<void> => {
    await apiClient.delete<BaseResponse<null>>(`/groups/admin/${id}`);
  },

  // ── Owner: groups ──────────────────────────────────────────────────
  listMine: async (
    params?: GroupQueryParams
  ): Promise<NormalizedPaginatedData<Group>> => {
    const response = await apiClient.get<ApiPaginatedResponse<Group>>(
      "/groups/mine",
      { params }
    );
    return normalizePaginatedResponse(response.data);
  },
  get: async (id: string): Promise<Group> => {
    const response = await apiClient.get<BaseResponse<Group>>(`/groups/${id}`);
    return response.data.data;
  },
  create: async (payload: CreateGroupRequest): Promise<Group> => {
    const response = await apiClient.post<BaseResponse<Group>>(
      "/groups",
      payload
    );
    return response.data.data;
  },
  update: async (id: string, payload: UpdateGroupRequest): Promise<Group> => {
    const response = await apiClient.patch<BaseResponse<Group>>(
      `/groups/${id}`,
      payload
    );
    return response.data.data;
  },
  remove: async (id: string): Promise<void> => {
    await apiClient.delete<BaseResponse<null>>(`/groups/${id}`);
  },

  // ── Owner: members & requests ──────────────────────────────────────
  listMembers: async (id: string): Promise<GroupMembership[]> => {
    const response = await apiClient.get<BaseResponse<GroupMembership[]>>(
      `/groups/${id}/members`
    );
    return response.data.data;
  },
  addMember: async (
    id: string,
    payload: AddGroupMemberRequest
  ): Promise<GroupMembership> => {
    const response = await apiClient.post<BaseResponse<GroupMembership>>(
      `/groups/${id}/members`,
      payload
    );
    return response.data.data;
  },
  removeMember: async (id: string, userId: string): Promise<void> => {
    await apiClient.delete<BaseResponse<null>>(
      `/groups/${id}/members/${userId}`
    );
  },
  memberInsights: async (
    id: string,
    userId: string
  ): Promise<GroupMemberInsights> => {
    const response = await apiClient.get<BaseResponse<GroupMemberInsights>>(
      `/groups/${id}/members/${userId}/insights`
    );
    return response.data.data;
  },
  generateInvite: async (id: string): Promise<{ inviteCode: string }> => {
    const response = await apiClient.post<BaseResponse<{ inviteCode: string }>>(
      `/groups/${id}/invite`
    );
    return response.data.data;
  },
  listRequests: async (id: string): Promise<GroupMembership[]> => {
    const response = await apiClient.get<BaseResponse<GroupMembership[]>>(
      `/groups/${id}/requests`
    );
    return response.data.data;
  },
  acceptRequest: async (id: string, membershipId: string): Promise<void> => {
    await apiClient.post<BaseResponse<null>>(
      `/groups/${id}/requests/${membershipId}/accept`
    );
  },
  rejectRequest: async (id: string, membershipId: string): Promise<void> => {
    await apiClient.post<BaseResponse<null>>(
      `/groups/${id}/requests/${membershipId}/reject`
    );
  },

  // ── Owner: scoped dashboard ────────────────────────────────────────
  dashboardOverview: async (): Promise<GroupDashboardOverview> => {
    const response = await apiClient.get<BaseResponse<GroupDashboardOverview>>(
      "/groups/dashboard/overview"
    );
    return response.data.data;
  },
  dashboardSubmissions: async (
    params?: GroupSubmissionsQueryParams
  ): Promise<NormalizedPaginatedData<GroupSubmissionSummary>> => {
    const response = await apiClient.get<
      ApiPaginatedResponse<GroupSubmissionSummary>
    >("/groups/dashboard/submissions", { params });
    return normalizePaginatedResponse(response.data);
  },

  // ── End user: discover / join / leave ──────────────────────────────
  discover: async (
    params?: GroupQueryParams
  ): Promise<NormalizedPaginatedData<DiscoverableGroup>> => {
    const response = await apiClient.get<ApiPaginatedResponse<DiscoverableGroup>>(
      "/groups/discover",
      { params }
    );
    return normalizePaginatedResponse(response.data);
  },
  join: async (id: string): Promise<void> => {
    await apiClient.post<BaseResponse<unknown>>(`/groups/${id}/join`);
  },
  invitePreview: async (code: string): Promise<GroupInvitePreview> => {
    const response = await apiClient.get<BaseResponse<GroupInvitePreview>>(
      `/groups/invite/${code}`
    );
    return response.data.data;
  },
  joinByInvite: async (code: string): Promise<void> => {
    await apiClient.post<BaseResponse<unknown>>(`/groups/invite/${code}/join`);
  },
  leave: async (id: string): Promise<void> => {
    await apiClient.delete<BaseResponse<null>>(`/groups/${id}/leave`);
  },
  myMemberships: async (): Promise<MyMembership[]> => {
    const response = await apiClient.get<BaseResponse<MyMembership[]>>(
      "/groups/memberships/mine"
    );
    return response.data.data;
  },
  stats: async (id: string): Promise<JoinedGroupStats> => {
    const response = await apiClient.get<BaseResponse<JoinedGroupStats>>(
      `/groups/${id}/stats`
    );
    return response.data.data;
  },
};
