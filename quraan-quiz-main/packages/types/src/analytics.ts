export type AnalyticsOverview = {
  users: {
    total: number;
    active: number;
    newToday: number;
    newThisWeek: number;
  };
  submissions: {
    total: number;
    today: number;
    thisWeek: number;
    avgPercentage: number;
    passRate: number;
  };
  questions: { total: number };
  dailyLogins: DailyCount[];
  dailyVisits: DailyCount[];
  visitsByCountry: { country: string; count: number }[];
  topCountries: { country: string; count: number }[];
};

export type DailySubmission = {
  date: string;
  count: number;
  avgScore: number;
};

export type DailyCount = {
  date: string;
  count: number;
};

export type ScoreDistribution = {
  range: string;
  count: number;
};

export type TopUser = {
  name: string;
  email: string;
  country?: string | null;
  submissions: number;
  avgScore: number;
};

export type SubmissionsAnalytics = {
  daily: DailySubmission[];
  scoreDistribution: ScoreDistribution[];
  topUsers: TopUser[];
};

export type DailyAuthMethod = {
  date: string;
  credentials: number;
  google: number;
};

export type UsersAnalytics = {
  dailyRegistrations: DailyCount[];
  countries: { country: string; count: number }[];
  authMethods: { google: number; credentials: number };
  authMethodsDaily: DailyAuthMethod[];
  activeVsInactive: { active: number; inactive: number };
  roleDistribution: { role: string; count: number }[];
};

export type TopCreator = {
  name: string;
  email: string | null;
  country: string | null;
  questions: number;
};

export type QuestionsAnalytics = {
  byLevel: { level: string; count: number }[];
  byFormat: { format: string; count: number }[];
  byQuestionType: { name: string; count: number }[];
  byPart: { part: number; count: number }[];
  bySurah: { surahNumber: number; count: number }[];
  topCreators: TopCreator[];
  dailyQuestions: DailyCount[];
};

export type TopGroup = {
  name: string;
  owner: string;
  members: number;
};

export type GroupsAnalytics = {
  totals: {
    totalGroups: number;
    activeMemberships: number;
    pendingRequests: number;
    owners: number;
    avgMembersPerGroup: number;
  };
  dailyGroups: DailyCount[];
  membershipStatus: { active: number; pending: number };
  topGroups: TopGroup[];
  membersDistribution: { range: string; count: number }[];
  applications: { pending: number; approved: number; rejected: number };
};
