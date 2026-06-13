import {
  GroupMembershipOrigin,
  GroupMembershipStatus,
} from '../schemas/group-membership.schema';

export interface IGroup {
  id: string;
  name: string;
  description: string | null;
  owner: string;
  inviteCode?: string | null;
  memberCount?: number;
  pendingCount?: number;
  createdAt?: Date;
  modifiedAt?: Date;
}

/** A group as seen by an administrator in the IAM workspace (any owner). */
export interface IAdminGroup {
  id: string;
  name: string;
  description: string | null;
  owner: string;
  ownerName: string;
  memberCount: number;
  pendingCount: number;
  createdAt?: Date;
}

export interface IGroupInvitePreview {
  id: string;
  name: string;
  description: string | null;
  ownerName: string;
  memberCount: number;
  alreadyMember: boolean;
  isOwner: boolean;
}

export interface IGroupMemberUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  country: string | null;
}

export interface IGroupMembership {
  id: string;
  group: string;
  membershipStatus: GroupMembershipStatus;
  requestedBy: GroupMembershipOrigin;
  user: IGroupMemberUser;
  createdAt?: Date;
}

/** A group as seen by an end user browsing/joining (with their membership state). */
export interface IDiscoverableGroup {
  id: string;
  name: string;
  description: string | null;
  ownerName: string;
  memberCount: number;
  myStatus: GroupMembershipStatus | null;
}

/** A membership row as seen by the end user ("my memberships"). */
export interface IMyMembership {
  id: string;
  group: string;
  groupName: string;
  ownerName: string;
  membershipStatus: GroupMembershipStatus;
  createdAt?: Date;
}
