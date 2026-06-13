export interface IAllowedFilters {
  questionType: boolean;
  level: boolean;
  part: boolean;
  hizb: boolean;
  quarter: boolean;
  surah: boolean;
}

export interface IGeneralSettings {
  allowedFilters: IAllowedFilters;
  quizQuestionsCount: number;
  /** Seconds per question. 0 = no timer. */
  questionTimeSeconds: number;
  /** Whether users can navigate back to previous questions. */
  allowGoBack: boolean;
  /** Max active members allowed in a single group. */
  maxMembersPerGroup: number;
  /** Max groups a single group owner may create. */
  maxGroupsPerOwner: number;
  /** Max groups a single end user may join (1-10). */
  maxGroupsPerEndUser: number;
  updatedAt?: Date;
}

export const DEFAULT_ALLOWED_FILTERS: IAllowedFilters = {
  questionType: true,
  level: true,
  part: true,
  hizb: true,
  quarter: true,
  surah: true,
};

export const DEFAULT_QUIZ_QUESTIONS_COUNT = 10;
export const MIN_QUIZ_QUESTIONS_COUNT = 1;
export const MAX_QUIZ_QUESTIONS_COUNT = 100;

/** 0 = no timer */
export const DEFAULT_QUESTION_TIME_SECONDS = 0;
export const MAX_QUESTION_TIME_SECONDS = 300;

export const DEFAULT_ALLOW_GO_BACK = true;

// ── Group limits ───────────────────────────────────────────────────────
export const DEFAULT_MAX_MEMBERS_PER_GROUP = 30;
export const MIN_MAX_MEMBERS_PER_GROUP = 1;
export const MAX_MAX_MEMBERS_PER_GROUP = 1000;

export const DEFAULT_MAX_GROUPS_PER_OWNER = 10;
export const MIN_MAX_GROUPS_PER_OWNER = 1;
export const MAX_MAX_GROUPS_PER_OWNER = 100;

export const DEFAULT_MAX_GROUPS_PER_END_USER = 5;
export const MIN_MAX_GROUPS_PER_END_USER = 1;
export const MAX_MAX_GROUPS_PER_END_USER = 10;

export const GENERAL_SETTINGS_KEY = 'general';
