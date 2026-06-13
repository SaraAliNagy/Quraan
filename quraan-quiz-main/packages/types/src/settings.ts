export type AllowedQuizFilters = {
  questionType: boolean;
  level: boolean;
  part: boolean;
  hizb: boolean;
  quarter: boolean;
  surah: boolean;
};

export type AllowedQuizFilterKey = keyof AllowedQuizFilters;

export type GeneralSettings = {
  allowedFilters: AllowedQuizFilters;
  quizQuestionsCount: number;
  /** Seconds per question. 0 = no timer. */
  questionTimeSeconds: number;
  /** Whether users can navigate back to a previous question. */
  allowGoBack: boolean;
  /** Max active members allowed in a single group. */
  maxMembersPerGroup: number;
  /** Max groups a single group owner may create. */
  maxGroupsPerOwner: number;
  /** Max groups a single end user may join (1-10). */
  maxGroupsPerEndUser: number;
  updatedAt?: string;
};

export type UpdateGeneralSettingsRequest = {
  allowedFilters?: Partial<AllowedQuizFilters>;
  quizQuestionsCount?: number;
  questionTimeSeconds?: number;
  allowGoBack?: boolean;
  maxMembersPerGroup?: number;
  maxGroupsPerOwner?: number;
  maxGroupsPerEndUser?: number;
};

export const QUIZ_QUESTIONS_COUNT_MIN = 1;
export const QUIZ_QUESTIONS_COUNT_MAX = 100;

export const MAX_MEMBERS_PER_GROUP_MIN = 1;
export const MAX_MEMBERS_PER_GROUP_MAX = 1000;
export const MAX_GROUPS_PER_OWNER_MIN = 1;
export const MAX_GROUPS_PER_OWNER_MAX = 100;
export const MAX_GROUPS_PER_END_USER_MIN = 1;
export const MAX_GROUPS_PER_END_USER_MAX = 10;
