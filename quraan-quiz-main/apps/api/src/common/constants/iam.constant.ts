export const SYSTEM_ROLE_SLUGS = {
  SUPER_ADMIN: 'super-admin',
  END_USER: 'end-user',
  GROUP_OWNER: 'group-owner',
} as const;

export const SYSTEM_CAPABILITIES = {
  SUPER: 'super',
  DASHBOARD_ACCESS: 'dashboard.access',
  QUESTIONS_LIST: 'questions.list',
  QUESTIONS_READ: 'questions.read',
  SETTINGS_READ: 'settings.read',
  SETTINGS_UPDATE: 'settings.update',
  SUBMISSIONS_READ: 'submissions.read',
  SUBMISSIONS_DELETE: 'submissions.delete',
  ANALYTICS_READ: 'analytics.read',
  /** Group Owner: create/manage own groups, members, and scoped dashboards. */
  GROUPS_MANAGE: 'groups.manage',
  /** Admin: review (approve/reject) become-a-group-owner applications. */
  GROUP_APPLICATIONS_REVIEW: 'group-applications.review',
  /** Admin: view all groups across owners (IAM workspace). */
  GROUPS_READ: 'groups.read',
  /** Admin: delete any group. */
  GROUPS_DELETE: 'groups.delete',
} as const;
