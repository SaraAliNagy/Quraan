"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { Label } from "@workspace/ui/components/label";
import { Textarea } from "@workspace/ui/components/textarea";
import { Badge } from "@workspace/ui/components/badge";
import { Skeleton } from "@workspace/ui/components/skeleton";
import {
  useApplyForGroupOwner,
  useMyGroupOwnerApplications,
} from "@workspace/api-client";
import type { GroupOwnerApplicationStatus } from "@workspace/types";
import { useDictionary } from "@/hooks/useDictionary";
import { useAuth } from "@/lib/auth/auth-context";
import { canApplyForGroupOwnership } from "@/lib/auth/capabilities";
import { formatDate } from "@/lib/date-utils";
import type { SupportedLocale } from "@workspace/i18n";

export function BecomeOwnerForm() {
  const { t } = useDictionary();
  const params = useParams();
  const locale = (params?.lang as SupportedLocale) || "en";
  const { user, status } = useAuth();
  const authenticated = status === "authenticated";

  const [message, setMessage] = React.useState("");
  const apply = useApplyForGroupOwner();
  const applications = useMyGroupOwnerApplications({ enabled: authenticated });

  if (!authenticated) {
    return (
      <Card>
        <CardContent className="grid gap-3 py-6 text-sm text-muted-foreground">
          <p>{t("groups.becomeOwner.loginRequired")}</p>
          <Button asChild className="w-fit">
            <Link href={`/${locale}/login`}>{t("navigation.login")}</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const alreadyOwner = !canApplyForGroupOwnership(user);
  const myApplications = applications.data ?? [];
  const pending = myApplications.find((a) => a.applicationStatus === "pending");

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    apply.mutate(
      { message: message.trim() || undefined },
      { onSuccess: () => setMessage("") },
    );
  };

  const statusLabel = (s: GroupOwnerApplicationStatus) =>
    s === "approved"
      ? t("groupApplications.approved")
      : s === "rejected"
        ? t("groupApplications.rejected")
        : t("groupApplications.pending");

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold">{t("groups.becomeOwner.title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("groups.becomeOwner.subtitle")}
        </p>
      </div>

      {alreadyOwner ? (
        <Card>
          <CardContent className="grid gap-3 py-6 text-sm">
            <p className="text-muted-foreground">
              {t("groups.becomeOwner.alreadyOwner")}
            </p>
            <Button asChild className="w-fit">
              <Link href={`/${locale}/dashboard/groups`}>
                {t("navigation.myGroups")}
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : pending ? (
        <Card>
          <CardContent className="py-6 text-sm text-muted-foreground">
            {t("groups.becomeOwner.pendingNotice")}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {t("groups.becomeOwner.title")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSubmit} className="grid gap-3">
              <div className="grid gap-1.5">
                <Label htmlFor="message">
                  {t("groups.becomeOwner.messageLabel")}
                </Label>
                <Textarea
                  id="message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={t("groups.becomeOwner.messagePlaceholder")}
                  rows={4}
                  maxLength={1000}
                />
              </div>
              {apply.isSuccess ? (
                <p className="text-sm text-primary">
                  {t("groups.becomeOwner.success")}
                </p>
              ) : null}
              <Button type="submit" disabled={apply.isPending} className="w-fit">
                {apply.isPending
                  ? t("groups.becomeOwner.submitting")
                  : t("groups.becomeOwner.submit")}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {t("groups.becomeOwner.history")}
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2">
          {applications.isLoading ? (
            <Skeleton className="h-12 w-full" />
          ) : myApplications.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t("groupApplications.empty")}
            </p>
          ) : (
            myApplications.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between gap-3 rounded-md border p-3"
              >
                <div className="grid gap-0.5">
                  <span className="text-sm">
                    {t("groups.becomeOwner.submittedOn")}:{" "}
                    {formatDate(a.createdAt, locale === "ar" ? "ar" : "en")}
                  </span>
                  {a.reviewNote ? (
                    <span className="text-xs text-muted-foreground">
                      {t("groups.becomeOwner.reviewNote")}: {a.reviewNote}
                    </span>
                  ) : null}
                </div>
                <Badge
                  variant={
                    a.applicationStatus === "approved"
                      ? "secondary"
                      : a.applicationStatus === "rejected"
                        ? "destructive"
                        : "outline"
                  }
                >
                  {statusLabel(a.applicationStatus)}
                </Badge>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
