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
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import { Textarea } from "@workspace/ui/components/textarea";
import { Badge } from "@workspace/ui/components/badge";
import { Skeleton } from "@workspace/ui/components/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog";
import {
  useCreateGroup,
  useDeleteGroup,
  useMyGroups,
} from "@workspace/api-client";
import { useDictionary } from "@/hooks/useDictionary";
import { useAuth } from "@/lib/auth/auth-context";
import { canManageGroups } from "@/lib/auth/capabilities";
import type { SupportedLocale } from "@workspace/i18n";

export function GroupsManager() {
  const { t } = useDictionary();
  const params = useParams();
  const locale = (params?.lang as SupportedLocale) || "en";
  const { user } = useAuth();
  const canManage = canManageGroups(user);

  const groups = useMyGroups({ pageSize: 100 }, { enabled: canManage });
  const createGroup = useCreateGroup();
  const deleteGroup = useDeleteGroup();

  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");

  if (!canManage) {
    return (
      <Card>
        <CardContent className="py-6 text-sm text-muted-foreground">
          {t("groups.manage.noAccess")}
        </CardContent>
      </Card>
    );
  }

  const items = groups.data?.items ?? [];

  const onCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    createGroup.mutate(
      { name: name.trim(), description: description.trim() || undefined },
      {
        onSuccess: () => {
          setName("");
          setDescription("");
          setOpen(false);
        },
      },
    );
  };

  const onDelete = (id: string) => {
    if (window.confirm(t("groups.manage.deleteConfirm"))) {
      deleteGroup.mutate(id);
    }
  };

  return (
    <div className="grid gap-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{t("groups.manage.title")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("groups.manage.subtitle")}
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>{t("groups.manage.create")}</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t("groups.manage.createTitle")}</DialogTitle>
            </DialogHeader>
            <form onSubmit={onCreate} className="grid gap-3">
              <div className="grid gap-1.5">
                <Label htmlFor="group-name">{t("groups.manage.nameLabel")}</Label>
                <Input
                  id="group-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t("groups.manage.namePlaceholder")}
                  maxLength={120}
                  required
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="group-desc">
                  {t("groups.manage.descriptionLabel")}
                </Label>
                <Textarea
                  id="group-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t("groups.manage.descriptionPlaceholder")}
                  maxLength={500}
                  rows={3}
                />
              </div>
              <Button
                type="submit"
                disabled={createGroup.isPending}
                className="w-fit"
              >
                {createGroup.isPending
                  ? t("groups.manage.saving")
                  : t("groups.manage.save")}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {groups.isLoading ? (
        <div className="grid gap-2">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : groups.isError ? (
        <Card>
          <CardContent className="py-6 text-sm text-destructive">
            {t("groups.manage.loadError")}
          </CardContent>
        </Card>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="py-6 text-sm text-muted-foreground">
            {t("groups.manage.empty")}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {items.map((group) => (
            <Card key={group.id}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{group.name}</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3">
                {group.description ? (
                  <p className="text-xs text-muted-foreground">
                    {group.description}
                  </p>
                ) : null}
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">
                    {t("groups.manage.members")}: {group.memberCount ?? 0}
                  </Badge>
                  {(group.pendingCount ?? 0) > 0 ? (
                    <Badge variant="outline">
                      {t("groups.manage.pending")}: {group.pendingCount}
                    </Badge>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/${locale}/dashboard/groups/${group.id}`}>
                      {t("groups.manage.manage")}
                    </Link>
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => onDelete(group.id)}
                    disabled={deleteGroup.isPending}
                  >
                    {t("groups.manage.delete")}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
