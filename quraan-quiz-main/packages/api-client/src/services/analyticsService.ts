import type {
  AnalyticsOverview,
  GroupsAnalytics,
  QuestionsAnalytics,
  SubmissionsAnalytics,
  UsersAnalytics,
} from "@workspace/types";
import { apiClient } from "../lib/axios";

type ApiResponse<T> = { data: T };

export const analyticsService = {
  async getOverview(): Promise<AnalyticsOverview> {
    const { data } = await apiClient.get<ApiResponse<AnalyticsOverview>>(
      "/analytics/overview",
    );
    return data.data;
  },

  async getSubmissions(): Promise<SubmissionsAnalytics> {
    const { data } = await apiClient.get<ApiResponse<SubmissionsAnalytics>>(
      "/analytics/submissions",
    );
    return data.data;
  },

  async getUsers(): Promise<UsersAnalytics> {
    const { data } = await apiClient.get<ApiResponse<UsersAnalytics>>(
      "/analytics/users",
    );
    return data.data;
  },

  async getQuestions(): Promise<QuestionsAnalytics> {
    const { data } = await apiClient.get<ApiResponse<QuestionsAnalytics>>(
      "/analytics/questions",
    );
    return data.data;
  },

  async getGroups(): Promise<GroupsAnalytics> {
    const { data } = await apiClient.get<ApiResponse<GroupsAnalytics>>(
      "/analytics/groups",
    );
    return data.data;
  },
};
