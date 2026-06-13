"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { UsersRound } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { Skeleton } from "@workspace/ui/components/skeleton";
import {
  toApiError,
  useInvitePreview,
  useJoinByInvite,
} from "@workspace/api-client";
import { useDictionary } from "@/hooks/useDictionary";
import { useAuth } from "@/lib/auth/auth-context";
import type { SupportedLocale } from "@workspace/i18n";

export function GroupInvite({ code }: { code: string }) {
  const { t, tp } = useDictionary();
  const params = useParams();
  const router = useRouter();
  const locale = (params?.lang as SupportedLocale) || "en";
  const { status } = useAuth();
  const authenticated = status === "authenticated";

  const preview = useInvitePreview(code, { enabled: authenticated });
  const joinByInvite = useJoinByInvite();
  const [error, setError] = React.useState<string | null>(null);

  if (!authenticated) {
    return (
      <Card>
        <CardContent className="grid gap-3 py-6 text-sm text-muted-foreground">
          <p>{t("groups.invite.subtitle")}</p>
          <Button asChild className="w-fit">
            <Link href={`/${locale}/login?next=/${locale}/groups/invite/${code}`}>
              {t("groups.invite.login")}
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (preview.isLoading) {
    return <Skeleton className="h-48 w-full" />;
  }

  if (preview.isError || !preview.data) {
    return (
      <Card>
        <CardContent className="grid gap-3 py-6 text-sm">
          <p className="text-destructive">{t("groups.invite.invalid")}</p>
          <Button asChild variant="outline" className="w-fit">
            <Link href={`/${locale}/groups/join`}>{t("groups.invite.back")}</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const group = preview.data;

  const onJoin = () => {
    setError(null);
    joinByInvite.mutate(code, {
      onSuccess: () => router.push(`/${locale}/groups/${group.id}/stats`),
      onError: (err) => {
        const apiError = toApiError(err);
        setError(apiError.message || t("groups.invite.invalid"));
      },
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("groups.invite.title")}</CardTitle>
        <p className="text-sm text-muted-foreground">
          {t("groups.invite.subtitle")}
        </p>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="rounded-md border p-4">
          <p className="text-lg font-semibold">{group.name}</p>
          {group.description ? (
            <p className="mt-1 text-sm text-muted-foreground">
              {group.description}
            </p>
          ) : null}
          <p className="mt-2 text-xs text-muted-foreground">
            {t("groups.invite.owner")}: {group.ownerName} ·{" "}
            <span className="inline-flex items-center gap-1">
              <UsersRound className="size-3" />
              {tp("groups.join.members", { count: group.memberCount })}
            </span>
          </p>
        </div>

        {error ? <p className="text-sm text-destructive">{error}</p> : null}

        {group.isOwner ? (
          <p className="text-sm text-muted-foreground">
            {t("groups.invite.isOwner")}
          </p>
        ) : group.alreadyMember ? (
          <div className="grid gap-2">
            <p className="text-sm text-muted-foreground">
              {t("groups.invite.alreadyMember")}
            </p>
            <Button asChild variant="outline" className="w-fit">
              <Link href={`/${locale}/groups/${group.id}/stats`}>
                {t("groups.stats.view")}
              </Link>
            </Button>
          </div>
        ) : (
          <Button
            onClick={onJoin}
            disabled={joinByInvite.isPending}
            className="w-fit"
          >
            {joinByInvite.isPending
              ? t("groups.invite.joining")
              : t("groups.invite.join")}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
