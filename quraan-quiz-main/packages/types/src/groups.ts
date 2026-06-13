export type GroupMembershipStatus = "pending" | "active";
export type GroupMembershipOrigin = "owner" | "user" | "invite";
export type GroupOwnerApplicationStatus = "pending" | "approved" | "rejected";

export type Group = {
  id: string;
  name: string;
  description: string | null;
  owner: string;
  inviteCode?: string | null;
  memberCount?: number;
  pendingCount?: number;
  createdAt?: string;
  modifiedAt?: string;
};

/** A group as seen by an administrator in the IAM workspace (any owner). */
export type AdminGroup = {
  id: string;
  name: string;
  description: string | null;
  owner: string;
  ownerName: string;
  memberCount: number;
  pendingCount: number;
  createdAt?: string;
};

export type GroupInvitePreview = {
  id: string;
  name: string;
  description: string | null;
  ownerName: string;
  memberCount: number;
  alreadyMember: boolean;
  isOwner: boolean;
};

export type GroupMemberUser = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  country: string | null;
};

export type GroupMembership = {
  id: string;
  group: string;
  membershipStatus: GroupMembershipStatus;
  requestedBy: GroupMembershipOrigin;
  user: GroupMemberUser;
  createdAt?: string;
};

/** A group as seen by an end user browsing/joining. */
export type DiscoverableGroup = {
  id: string;
  name: string;
  description: string | null;
  ownerName: string;
  memberCount: number;
  myStatus: GroupMembershipStatus | null;
};

/** A membership row as seen by the end user ("my memberships"). */
export type MyMembership = {
  id: string;
  group: string;
  groupName: string;
  ownerName: string;
  membershipStatus: GroupMembershipStatus;
  createdAt?: string;
};

export type CreateGroupRequest = {
  name: string;
  description?: string;
};

export type UpdateGroupRequest = Partial<CreateGroupRequest>;

export type AddGroupMemberRequest = {
  /** Email or phone of an existing user. */
  identifier: string;
};

// ── Scoped dashboard ──────────────────────────────────────────────────

export type GroupDailyPoint = { date: string; count: number };

export type GroupDashboardOverview = {
  groupCount: number;
  memberCount: number;
  submissions: {
    total: number;
    today: number;
    thisWeek: number;
    avgPercentage: number;
    passing: number;
  };
  dailySubmissions: GroupDailyPoint[];
  /** Per-group daily submission series (last 30 days). */
  groups: Array<{ id: string; name: string; daily: GroupDailyPoint[] }>;
};

export type GroupSubmissionSummary = {
  id: string;
  user?: { id: string; name: string; email: string; country: string | null };
  /** Names of the owner's groups this member belongs to. */
  groups: string[];
  totalQuestions: number;
  score?: number;
  percentage?: number;
  submittedAt?: string;
};

export type GroupSubmissionsQueryParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  groupId?: string;
  dateFrom?: string;
  dateTo?: string;
  minPercentage?: number;
  maxPercentage?: number;
};

/** Stats shown to an active member about a group they joined. */
export type JoinedGroupStats = {
  group: {
    id: string;
    name: string;
    ownerName: string;
    memberCount: number;
    totalSubmissions: number;
    avgPercentage: number;
  };
  me: {
    submissions: number;
    avgPercentage: number;
    bestPercentage: number;
    rank: number | null;
    rankOutOf: number;
  };
};

export type GroupMemberInsights = {
  user: { id: string; name: string; email: string; country: string | null } | null;
  joinedAt: string | null;
  totalSubmissions: number;
  avgPercentage: number;
  bestPercentage: number;
  lastSubmittedAt: string | null;
  recent: Array<{
    id: string;
    totalQuestions: number;
    score?: number;
    percentage?: number;
    submittedAt?: string;
  }>;
};

// ── Group owner applications ──────────────────────────────────────────

export type GroupOwnerApplicationApplicant = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  country: string | null;
};

export type GroupOwnerApplication = {
  id: string;
  user: GroupOwnerApplicationApplicant;
  message: string | null;
  applicationStatus: GroupOwnerApplicationStatus;
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt?: string;
};

export type CreateGroupOwnerApplicationRequest = {
  message?: string;
};

export type ReviewGroupOwnerApplicationRequest = {
  reviewNote?: string;
};

export type GroupQueryParams = {
  page?: number;
  pageSize?: number;
  search?: string;
};

export type GroupApplicationQueryParams = GroupQueryParams & {
  status?: GroupOwnerApplicationStatus;
};
