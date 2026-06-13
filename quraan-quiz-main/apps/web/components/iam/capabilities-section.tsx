"use client";

import * as React from "react";
import {
  toApiError,
  useCapabilities,
  useDeleteCapability,
  useUpdateCapability,
} from "@workspace/api-client";
import type { Capability } from "@workspace/types";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table";
import { Textarea } from "@workspace/ui/components/textarea";
import { useDictionary } from "@/hooks/useDictionary";

type CapabilitiesSectionProps = {
  canUpdate: boolean;
  canDelete: boolean;
};

type CapabilityFormState = {
  name: string;
  slug: string;
  description: string;
};

const PAGE_SIZE = 10;

const emptyCapabilityForm = (): CapabilityFormState => ({
  name: "",
  slug: "",
  description: "",
});

const mapCapabilityToForm = (capability: Capability): CapabilityFormState => ({
  name: capability.name ?? "",
  slug: capability.slug ?? "",
  description: capability.description ?? "",
});

const getErrorMessage = (error: unknown, fallback: string): string => {
  const normalized = toApiError(error);
  return normalized.message || fallback;
};

export function CapabilitiesSection({
  canUpdate,
  canDelete,
}: CapabilitiesSectionProps) {
  const { t } = useDictionary();
  const showActions = canUpdate || canDelete;
  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const [editOpen, setEditOpen] = React.useState(false);
  const [editingCapability, setEditingCapability] = React.useState<Capability | null>(
    null
  );
  const [editForm, setEditForm] = React.useState<CapabilityFormState>(
    emptyCapabilityForm()
  );
  const [feedbackError, setFeedbackError] = React.useState<string | null>(null);

  const capabilitiesQuery = useCapabilities({
    page,
    pageSize: PAGE_SIZE,
    search: search.trim() || undefined,
  });
  const updateCapability = useUpdateCapability();
  const deleteCapability = useDeleteCapability();

  const capabilities = capabilitiesQuery.data?.items ?? [];
  const pagination = capabilitiesQuery.data?.pagination;

  const openEditDialog = (capability: Capability) => {
    setFeedbackError(null);
    setEditingCapability(capability);
    setEditForm(mapCapabilityToForm(capability));
    setEditOpen(true);
  };

  const handleUpdate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingCapability) return;
    setFeedbackError(null);

    try {
      await updateCapability.mutateAsync({
        id: editingCapability.id,
        payload: {
          name: editForm.name.trim() || undefined,
          slug: editForm.slug.trim() || undefined,
          description: editForm.description.trim() || undefined,
        },
      });
      setEditOpen(false);
      setEditingCapability(null);
    } catch (error) {
      setFeedbackError(getErrorMessage(error, t("iam.errors.save")));
    }
  };

  const handleDelete = async (capability: Capability) => {
    if (!window.confirm(t("iam.capabilities.confirmDelete"))) {
      return;
    }

    setFeedbackError(null);
    try {
      await deleteCapability.mutateAsync(capability.id);
    } catch (error) {
      setFeedbackError(getErrorMessage(error, t("iam.errors.delete")));
    }
  };

  return (
    <Card>
      <CardHeader className="gap-4">
        <div>
          <CardTitle>{t("iam.capabilities.title")}</CardTitle>
          <CardDescription>{t("iam.capabilities.subtitle")}</CardDescription>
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
        {capabilitiesQuery.isError && (
          <p className="text-sm text-destructive">{t("iam.errors.load")}</p>
        )}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("iam.capabilities.columns.name")}</TableHead>
              <TableHead>{t("iam.capabilities.columns.slug")}</TableHead>
              <TableHead>{t("iam.capabilities.columns.removable")}</TableHead>
              {showActions && (
                <TableHead className="text-right">
                  {t("iam.capabilities.columns.actions")}
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {capabilitiesQuery.isLoading ? (
              <TableRow>
                <TableCell
                  colSpan={showActions ? 4 : 3}
                  className="text-muted-foreground"
                >
                  {t("iam.loading")}
                </TableCell>
              </TableRow>
            ) : capabilities.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={showActions ? 4 : 3}
                  className="text-muted-foreground"
                >
                  {t("iam.empty")}
                </TableCell>
              </TableRow>
            ) : (
              capabilities.map((capability) => (
                <TableRow key={capability.id}>
                  <TableCell className="font-medium">{capability.name}</TableCell>
                  <TableCell>{capability.slug}</TableCell>
                  <TableCell>
                    <Badge variant={capability.removable ? "secondary" : "default"}>
                      {capability.removable
                        ? t("iam.capabilities.removable.yes")
                        : t("iam.capabilities.removable.no")}
                    </Badge>
                  </TableCell>
                  {showActions && (
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        {canUpdate && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEditDialog(capability)}
                          >
                            {t("iam.actions.edit")}
                          </Button>
                        )}
                        {canDelete && (
                          <Button
                            size="sm"
                            variant="outline-destructive"
                            onClick={() => void handleDelete(capability)}
                            disabled={!capability.removable}
                          >
                            {t("iam.actions.delete")}
                          </Button>
                        )}
                      </div>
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

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("iam.capabilities.editTitle")}</DialogTitle>
            <DialogDescription>
              {t("iam.capabilities.editDescription")}
            </DialogDescription>
          </DialogHeader>
          <form className="grid gap-4" onSubmit={handleUpdate}>
            <div className="grid gap-2">
              <Label htmlFor="edit-capability-name">{t("iam.capabilities.form.name")}</Label>
              <Input
                id="edit-capability-name"
                value={editForm.name}
                onChange={(event) =>
                  setEditForm((current) => ({ ...current, name: event.target.value }))
                }
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-capability-slug">{t("iam.capabilities.form.slug")}</Label>
              <Input
                id="edit-capability-slug"
                value={editForm.slug}
                onChange={(event) =>
                  setEditForm((current) => ({ ...current, slug: event.target.value }))
                }
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-capability-description">
                {t("iam.capabilities.form.description")}
              </Label>
              <Textarea
                id="edit-capability-description"
                value={editForm.description}
                onChange={(event) =>
                  setEditForm((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
              />
            </div>
            {feedbackError && <p className="text-sm text-destructive">{feedbackError}</p>}
            <DialogFooter>
              <Button variant="outline" type="button" onClick={() => setEditOpen(false)}>
                {t("iam.actions.cancel")}
              </Button>
              <Button type="submit" disabled={updateCapability.isPending}>
                {updateCapability.isPending
                  ? t("iam.actions.saving")
                  : t("iam.actions.save")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
