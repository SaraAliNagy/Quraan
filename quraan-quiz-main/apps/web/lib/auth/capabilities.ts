import type { AuthenticatedUser } from "@workspace/types";

export const SUPER_CAPABILITY = "super";
export const DASHBOARD_ACCESS_CAPABILITY = "dashboard.access";
export const GROUPS_MANAGE_CAPABILITY = "groups.manage";
export const GROUP_APPLICATIONS_REVIEW_CAPABILITY = "group-applications.review";
export const GROUP_OWNER_ROLE_SLUG = "group-owner";
export const SUPER_ADMIN_ROLE_SLUG = "super-admin";

const normalizeCapabilities = (
  capabilities: readonly string[] | null | undefined
): string[] => {
  return capabilities?.filter((capability): capability is string => !!capability) ?? [];
};

const getUserCapabilities = (user: AuthenticatedUser | null | undefined): string[] => {
  return normalizeCapabilities(user?.role?.capabilities);
};

export const isSuperUser = (user: AuthenticatedUser | null | undefined): boolean => {
  return getUserCapabilities(user).includes(SUPER_CAPABILITY);
};

export const hasCapabilityValue = (
  capabilities: readonly string[] | null | undefined,
  capability: string
): boolean => {
  const normalizedCapabilities = normalizeCapabilities(capabilities);
  if (normalizedCapabilities.includes(SUPER_CAPABILITY)) {
    return true;
  }

  return normalizedCapabilities.includes(capability);
};

export const hasCapability = (
  user: AuthenticatedUser | null | undefined,
  capability: string
): boolean => {
  return hasCapabilityValue(getUserCapabilities(user), capability);
};

export const hasAnyCapability = (
  user: AuthenticatedUser | null | undefined,
  requiredCapabilities: string[]
): boolean => {
  return requiredCapabilities.some((capability) =>
    hasCapability(user, capability)
  );
};

export const canAccessDashboard = (
  user: AuthenticatedUser | null | undefined
): boolean => {
  return hasCapability(user, DASHBOARD_ACCESS_CAPABILITY);
};

export const canManageGroups = (
  user: AuthenticatedUser | null | undefined
): boolean => {
  return hasCapability(user, GROUPS_MANAGE_CAPABILITY);
};

export const canReviewGroupApplications = (
  user: AuthenticatedUser | null | undefined
): boolean => {
  return hasCapability(user, GROUP_APPLICATIONS_REVIEW_CAPABILITY);
};

/**
 * Whether to surface the "Become a group owner" CTA — only for plain end users
 * who are not already a group owner, an admin, or otherwise privileged.
 */
export const canApplyForGroupOwnership = (
  user: AuthenticatedUser | null | undefined
): boolean => {
  if (!user) return false;
  if (isSuperUser(user)) return false;
  const slug = user.role?.slug;
  if (slug === GROUP_OWNER_ROLE_SLUG || slug === SUPER_ADMIN_ROLE_SLUG) {
    return false;
  }
  return !canManageGroups(user);
};
