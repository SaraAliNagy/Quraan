"use client";

import * as React from "react";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { Badge } from "@workspace/ui/components/badge";
import { Skeleton } from "@workspace/ui/components/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";
import {
  useApproveGroupOwnerApplication,
  useGroupOwnerApplications,
  useRejectGroupOwnerApplication,
} from "@workspace/api-client";
import type {
  GroupOwnerApplication,
  GroupOwnerApplicationStatus,
} from "@workspace/types";
import { formatDate } from "@/lib/date-utils";
import { useDictionary } from "@/hooks/useDictionary";
import { useAuth } from "@/lib/auth/auth-context";
import { canReviewGroupApplications } from "@/lib/auth/capabilities";

type StatusFilter = "all" | GroupOwnerApplicationStatus;

export function ApplicationsReview() {
  const { t, locale } = useDictionary();
  const { user } = useAuth();
  const canReview = canReviewGroupApplications(user);

  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("pending");

  const query = useGroupOwnerApplications(
    {
      pageSize: 100,
      status: statusFilter === "all" ? undefined : statusFilter,
    },
    { enabled: canReview },
  );
  const approve = useApproveGroupOwnerApplication();
  const reject = useRejectGroupOwnerApplication();

  if (!canReview) {
    return (
      <Card>
        <CardContent className="py-6 text-sm text-muted-foreground">
          {t("groupApplications.noAccess")}
        </CardContent>
      </Card>
    );
  }

  const items = query.data?.items ?? [];

  const onApprove = (id: string) => {
    if (window.confirm(t("groupApplications.approveConfirm"))) {
      approve.mutate({ id, payload: {} });
    }
  };
  const onReject = (id: string) => {
    if (window.confirm(t("groupApplications.rejectConfirm"))) {
      reject.mutate({ id, payload: {} });
    }
  };

  return (
    <div className="grid gap-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">
            {t("groupApplications.title")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("groupApplications.subtitle")}
          </p>
        </div>
        <Select
          value={statusFilter}
          onValueChange={(v) => setStatusFilter(v as StatusFilter)}
        >
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("groupApplications.filterAll")}</SelectItem>
            <SelectItem value="pending">
              {t("groupApplications.pending")}
            </SelectItem>
            <SelectItem value="approved">
              {t("groupApplications.approved")}
            </SelectItem>
            <SelectItem value="rejected">
              {t("groupApplications.rejected")}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      {query.isLoading ? (
        <div className="grid gap-2">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : query.isError ? (
        <Card>
          <CardContent className="py-6 text-sm text-destructive">
            {t("groupApplications.loadError")}
          </CardContent>
        </Card>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="py-6 text-sm text-muted-foreground">
            {t("groupApplications.empty")}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {items.map((application) => (
            <ApplicationCard
              key={application.id}
              application={application}
              locale={locale}
              onApprove={() => onApprove(application.id)}
              onReject={() => onReject(application.id)}
              busy={approve.isPending || reject.isPending}
              applicantLabel={t("groupApplications.applicant")}
              messageLabel={t("groupApplications.message")}
              noMessageLabel={t("groupApplications.noMessage")}
              submittedLabel={t("groupApplications.submitted")}
              approveLabel={t("groupApplications.approve")}
              rejectLabel={t("groupApplications.reject")}
              statusLabel={
                application.applicationStatus === "approved"
                  ? t("groupApplications.approved")
                  : application.applicationStatus === "rejected"
                    ? t("groupApplications.rejected")
                    : t("groupApplications.pending")
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ApplicationCard({
  application,
  locale,
  onApprove,
  onReject,
  busy,
  applicantLabel,
  messageLabel,
  noMessageLabel,
  submittedLabel,
  approveLabel,
  rejectLabel,
  statusLabel,
}: {
  application: GroupOwnerApplication;
  locale: string;
  onApprove: () => void;
  onReject: () => void;
  busy: boolean;
  applicantLabel: string;
  messageLabel: string;
  noMessageLabel: string;
  submittedLabel: string;
  approveLabel: string;
  rejectLabel: string;
  statusLabel: string;
}) {
  const isPending = application.applicationStatus === "pending";
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3 pb-2">
        <CardTitle className="text-base">
          <span className="text-xs font-normal uppercase tracking-widest text-muted-foreground">
            {applicantLabel}
          </span>
          <br />
          {application.user.name}
        </CardTitle>
        <Badge
          variant={
            application.applicationStatus === "approved"
              ? "secondary"
              : application.applicationStatus === "rejected"
                ? "destructive"
                : "outline"
          }
        >
          {statusLabel}
        </Badge>
      </CardHeader>
      <CardContent className="grid gap-3">
        <p className="text-xs text-muted-foreground">{application.user.email}</p>
        <div className="grid gap-0.5">
          <span className="text-xs uppercase tracking-widest text-muted-foreground">
            {messageLabel}
          </span>
          <span className="text-sm">
            {application.message || noMessageLabel}
          </span>
        </div>
        <span className="text-xs text-muted-foreground">
          {submittedLabel}:{" "}
          {formatDate(application.createdAt, locale === "ar" ? "ar" : "en")}
        </span>
        {isPending ? (
          <div className="flex items-center gap-2 pt-1">
            <Button size="sm" onClick={onApprove} disabled={busy}>
              {approveLabel}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={onReject}
              disabled={busy}
            >
              {rejectLabel}
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
