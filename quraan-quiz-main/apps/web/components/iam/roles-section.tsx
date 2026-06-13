"use client";

import * as React from "react";
import {
  toApiError,
  useCapabilities,
  useCreateRole,
  useDeleteRole,
  useRoles,
  useUpdateRole,
} from "@workspace/api-client";
import type { Capability, Role } from "@workspace/types";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { Checkbox } from "@workspace/ui/components/checkbox";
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

type RolesSectionProps = {
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  canReadCapabilities: boolean;
};

type RoleFormState = {
  name: string;
  slug: string;
  description: string;
  capabilities: string[];
};

const PAGE_SIZE = 10;

const emptyRoleForm = (): RoleFormState => ({
  name: "",
  slug: "",
  description: "",
  capabilities: [],
});

const mapRoleToForm = (role: Role): RoleFormState => ({
  name: role.name ?? "",
  slug: role.slug ?? "",
  description: role.description ?? "",
  capabilities: role.capabilities ?? [],
});

const toggleCapability = (current: string[], slug: string): string[] => {
  if (current.includes(slug)) {
    return current.filter((item) => item !== slug);
  }
  return [...current, slug];
};

const getErrorMessage = (error: unknown, fallback: string): string => {
  const normalized = toApiError(error);
  return normalized.message || fallback;
};

export function RolesSection({
  canCreate,
  canUpdate,
  canDelete,
  canReadCapabilities,
}: RolesSectionProps) {
  const { t } = useDictionary();
  const showActions = canUpdate || canDelete;
  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const [createOpen, setCreateOpen] = React.useState(false);
  const [editOpen, setEditOpen] = React.useState(false);
  const [editingRole, setEditingRole] = React.useState<Role | null>(null);
  const [createForm, setCreateForm] = React.useState<RoleFormState>(emptyRoleForm());
  const [editForm, setEditForm] = React.useState<RoleFormState>(emptyRoleForm());
  const [feedbackError, setFeedbackError] = React.useState<string | null>(null);

  const rolesQuery = useRoles({
    page,
    pageSize: PAGE_SIZE,
    search: search.trim() || undefined,
  });
  const capabilitiesQuery = useCapabilities(
    { page: 1, pageSize: 200 },
    { enabled: canReadCapabilities && (canCreate || canUpdate) }
  );

  const createRole = useCreateRole();
  const updateRole = useUpdateRole();
  const deleteRole = useDeleteRole();

  const roles = rolesQuery.data?.items ?? [];
  const pagination = rolesQuery.data?.pagination;
  const capabilities: Capability[] = capabilitiesQuery.data?.items ?? [];

  const openEditDialog = (role: Role) => {
    setFeedbackError(null);
    setEditingRole(role);
    setEditForm(mapRoleToForm(role));
    setEditOpen(true);
  };

  const handleCreate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedbackError(null);

    try {
      await createRole.mutateAsync({
        name: createForm.name.trim(),
        slug: createForm.slug.trim(),
        description: createForm.description.trim() || undefined,
        capabilities: createForm.capabilities,
      });
      setCreateForm(emptyRoleForm());
      setCreateOpen(false);
    } catch (error) {
      setFeedbackError(getErrorMessage(error, t("iam.errors.save")));
    }
  };

  const handleUpdate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingRole) return;
    setFeedbackError(null);

    try {
      await updateRole.mutateAsync({
        id: editingRole.id,
        payload: {
          name: editForm.name.trim() || undefined,
          slug: editForm.slug.trim() || undefined,
          description: editForm.description.trim() || undefined,
          capabilities: editForm.capabilities,
        },
      });
      setEditOpen(false);
      setEditingRole(null);
    } catch (error) {
      setFeedbackError(getErrorMessage(error, t("iam.errors.save")));
    }
  };

  const handleDelete = async (role: Role) => {
    if (!window.confirm(t("iam.roles.confirmDelete"))) {
      return;
    }

    setFeedbackError(null);
    try {
      await deleteRole.mutateAsync(role.id);
    } catch (error) {
      setFeedbackError(getErrorMessage(error, t("iam.errors.delete")));
    }
  };

  return (
    <Card>
      <CardHeader className="gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>{t("iam.roles.title")}</CardTitle>
            <CardDescription>{t("iam.roles.subtitle")}</CardDescription>
          </div>
          {canCreate && (
            <Button
              onClick={() => {
                setFeedbackError(null);
                setCreateForm(emptyRoleForm());
                setCreateOpen(true);
              }}
            >
              {t("iam.roles.createAction")}
            </Button>
          )}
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
        {rolesQuery.isError && <p className="text-sm text-destructive">{t("iam.errors.load")}</p>}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("iam.roles.columns.name")}</TableHead>
              <TableHead>{t("iam.roles.columns.slug")}</TableHead>
              <TableHead>{t("iam.roles.columns.capabilities")}</TableHead>
              <TableHead>{t("iam.roles.columns.removable")}</TableHead>
              {showActions && (
                <TableHead className="text-right">{t("iam.roles.columns.actions")}</TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rolesQuery.isLoading ? (
              <TableRow>
                <TableCell
                  colSpan={showActions ? 5 : 4}
                  className="text-muted-foreground"
                >
                  {t("iam.loading")}
                </TableCell>
              </TableRow>
            ) : roles.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={showActions ? 5 : 4}
                  className="text-muted-foreground"
                >
                  {t("iam.empty")}
                </TableCell>
              </TableRow>
            ) : (
              roles.map((role) => (
                <TableRow key={role.id}>
                  <TableCell className="font-medium">{role.name}</TableCell>
                  <TableCell>{role.slug}</TableCell>
                  <TableCell>{role.capabilities.length}</TableCell>
                  <TableCell>
                    <Badge variant={role.removable ? "secondary" : "default"}>
                      {role.removable
                        ? t("iam.roles.removable.yes")
                        : t("iam.roles.removable.no")}
                    </Badge>
                  </TableCell>
                  {showActions && (
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        {canUpdate && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEditDialog(role)}
                          >
                            {t("iam.actions.edit")}
                          </Button>
                        )}
                        {canDelete && (
                          <Button
                            size="sm"
                            variant="outline-destructive"
                            onClick={() => void handleDelete(role)}
                            disabled={!role.removable}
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

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t("iam.roles.createTitle")}</DialogTitle>
            <DialogDescription>{t("iam.roles.createDescription")}</DialogDescription>
          </DialogHeader>
          <form className="grid gap-4" onSubmit={handleCreate}>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="create-role-name">{t("iam.roles.form.name")}</Label>
                <Input
                  id="create-role-name"
                  value={createForm.name}
                  onChange={(event) =>
                    setCreateForm((current) => ({ ...current, name: event.target.value }))
                  }
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="create-role-slug">{t("iam.roles.form.slug")}</Label>
                <Input
                  id="create-role-slug"
                  value={createForm.slug}
                  onChange={(event) =>
                    setCreateForm((current) => ({ ...current, slug: event.target.value }))
                  }
                  required
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="create-role-description">{t("iam.roles.form.description")}</Label>
              <Textarea
                id="create-role-description"
                value={createForm.description}
                onChange={(event) =>
                  setCreateForm((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
              />
            </div>
            <div className="grid gap-2">
              <Label>{t("iam.roles.form.capabilities")}</Label>
              <div className="max-h-52 space-y-2 overflow-y-auto rounded-md border p-3">
                {capabilities.map((capability) => (
                  <label
                    key={capability.id}
                    className="flex cursor-pointer items-center gap-2 text-sm"
                  >
                    <Checkbox
                      checked={createForm.capabilities.includes(capability.slug)}
                      onCheckedChange={() =>
                        setCreateForm((current) => ({
                          ...current,
                          capabilities: toggleCapability(
                            current.capabilities,
                            capability.slug
                          ),
                        }))
                      }
                    />
                    <span>{capability.slug}</span>
                  </label>
                ))}
              </div>
            </div>
            {feedbackError && <p className="text-sm text-destructive">{feedbackError}</p>}
            <DialogFooter>
              <Button variant="outline" type="button" onClick={() => setCreateOpen(false)}>
                {t("iam.actions.cancel")}
              </Button>
              <Button type="submit" disabled={createRole.isPending}>
                {createRole.isPending ? t("iam.actions.saving") : t("iam.actions.create")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t("iam.roles.editTitle")}</DialogTitle>
            <DialogDescription>{t("iam.roles.editDescription")}</DialogDescription>
          </DialogHeader>
          <form className="grid gap-4" onSubmit={handleUpdate}>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="edit-role-name">{t("iam.roles.form.name")}</Label>
                <Input
                  id="edit-role-name"
                  value={editForm.name}
                  onChange={(event) =>
                    setEditForm((current) => ({ ...current, name: event.target.value }))
                  }
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-role-slug">{t("iam.roles.form.slug")}</Label>
                <Input
                  id="edit-role-slug"
                  value={editForm.slug}
                  onChange={(event) =>
                    setEditForm((current) => ({ ...current, slug: event.target.value }))
                  }
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-role-description">{t("iam.roles.form.description")}</Label>
              <Textarea
                id="edit-role-description"
                value={editForm.description}
                onChange={(event) =>
                  setEditForm((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
              />
            </div>
            <div className="grid gap-2">
              <Label>{t("iam.roles.form.capabilities")}</Label>
              <div className="max-h-52 space-y-2 overflow-y-auto rounded-md border p-3">
                {capabilities.map((capability) => (
                  <label
                    key={capability.id}
                    className="flex cursor-pointer items-center gap-2 text-sm"
                  >
                    <Checkbox
                      checked={editForm.capabilities.includes(capability.slug)}
                      onCheckedChange={() =>
                        setEditForm((current) => ({
                          ...current,
                          capabilities: toggleCapability(
                            current.capabilities,
                            capability.slug
                          ),
                        }))
                      }
                    />
                    <span>{capability.slug}</span>
                  </label>
                ))}
              </div>
            </div>
            {feedbackError && <p className="text-sm text-destructive">{feedbackError}</p>}
            <DialogFooter>
              <Button variant="outline" type="button" onClick={() => setEditOpen(false)}>
                {t("iam.actions.cancel")}
              </Button>
              <Button type="submit" disabled={updateRole.isPending}>
                {updateRole.isPending ? t("iam.actions.saving") : t("iam.actions.save")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
