import { useQuery } from "@tanstack/react-query";
import { analyticsService } from "../services/analyticsService";

export const useAnalyticsOverview = (options?: { enabled?: boolean }) =>
  useQuery({
    queryKey: ["analytics", "overview"],
    queryFn: analyticsService.getOverview,
    staleTime: 60_000,
    ...options,
  });

export const useSubmissionsAnalytics = (options?: { enabled?: boolean }) =>
  useQuery({
    queryKey: ["analytics", "submissions"],
    queryFn: analyticsService.getSubmissions,
    staleTime: 60_000,
    ...options,
  });

export const useUsersAnalytics = (options?: { enabled?: boolean }) =>
  useQuery({
    queryKey: ["analytics", "users"],
    queryFn: analyticsService.getUsers,
    staleTime: 60_000,
    ...options,
  });

export const useQuestionsAnalytics = (options?: { enabled?: boolean }) =>
  useQuery({
    queryKey: ["analytics", "questions"],
    queryFn: analyticsService.getQuestions,
    staleTime: 60_000,
    ...options,
  });

export const useGroupsAnalytics = (options?: { enabled?: boolean }) =>
  useQuery({
    queryKey: ["analytics", "groups"],
    queryFn: analyticsService.getGroups,
    staleTime: 60_000,
    ...options,
  });
