"use client";

import * as React from "react";
import { toApiError, useAdminGroups, useAdminDeleteGroup } from "@workspace/api-client";
import type { AdminGroup } from "@workspace/types";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { Input } from "@workspace/ui/components/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table";
import { useDictionary } from "@/hooks/useDictionary";
import { formatDate } from "@/lib/date-utils";

type GroupsSectionProps = {
  canDelete: boolean;
};

const PAGE_SIZE = 10;

export function GroupsSection({ canDelete }: GroupsSectionProps) {
  const { t, locale } = useDictionary();
  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const [feedbackError, setFeedbackError] = React.useState<string | null>(null);

  const groupsQuery = useAdminGroups({
    page,
    pageSize: PAGE_SIZE,
    search: search.trim() || undefined,
  });
  const deleteGroup = useAdminDeleteGroup();

  const groups = groupsQuery.data?.items ?? [];
  const pagination = groupsQuery.data?.pagination;
  const colSpan = canDelete ? 6 : 5;

  const handleDelete = async (group: AdminGroup) => {
    if (!window.confirm(t("iam.groups.confirmDelete"))) return;
    setFeedbackError(null);
    try {
      await deleteGroup.mutateAsync(group.id);
    } catch (error) {
      setFeedbackError(toApiError(error).message || t("iam.errors.delete"));
    }
  };

  return (
    <Card>
      <CardHeader className="gap-4">
        <div>
          <CardTitle>{t("iam.groups.title")}</CardTitle>
          <CardDescription>{t("iam.groups.subtitle")}</CardDescription>
        </div>
        <Input
          value={search}
          onChange={(event) => {
            setPage(1);
            setSearch(event.target.value);
          }}
          placeholder={t("iam.searchPlaceholder")}
        />
      </CardHeader>
      <CardContent className="grid gap-4">
        {feedbackError && <p className="text-sm text-destructive">{feedbackError}</p>}
        {groupsQuery.isError && (
          <p className="text-sm text-destructive">{t("iam.errors.load")}</p>
        )}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("iam.groups.columns.name")}</TableHead>
              <TableHead>{t("iam.groups.columns.owner")}</TableHead>
              <TableHead>{t("iam.groups.columns.members")}</TableHead>
              <TableHead>{t("iam.groups.columns.pending")}</TableHead>
              <TableHead>{t("iam.groups.columns.created")}</TableHead>
              {canDelete && (
                <TableHead className="text-right">
                  {t("iam.groups.columns.actions")}
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {groupsQuery.isLoading ? (
              <TableRow>
                <TableCell colSpan={colSpan} className="text-muted-foreground">
                  {t("iam.loading")}
                </TableCell>
              </TableRow>
            ) : groups.length === 0 ? (
              <TableRow>
                <TableCell colSpan={colSpan} className="text-muted-foreground">
                  {t("iam.empty")}
                </TableCell>
              </TableRow>
            ) : (
              groups.map((group) => (
                <TableRow key={group.id}>
                  <TableCell className="font-medium">{group.name}</TableCell>
                  <TableCell>{group.ownerName || "—"}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">{group.memberCount}</Badge>
                  </TableCell>
                  <TableCell>
                    {group.pendingCount > 0 ? (
                      <Badge variant="outline">{group.pendingCount}</Badge>
                    ) : (
                      <span className="text-muted-foreground">0</span>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDate(group.createdAt, locale === "ar" ? "ar" : "en")}
                  </TableCell>
                  {canDelete && (
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline-destructive"
                        onClick={() => void handleDelete(group)}
                        disabled={deleteGroup.isPending}
                      >
                        {t("iam.actions.delete")}
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {t("iam.pagination.page")} {pagination?.page ?? 1}/{pagination?.totalPages ?? 1}
          </p>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={!pagination || pagination.page <= 1}
            >
              {t("iam.pagination.previous")}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setPage((current) => current + 1)}
              disabled={!pagination || pagination.page >= pagination.totalPages}
            >
              {t("iam.pagination.next")}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
