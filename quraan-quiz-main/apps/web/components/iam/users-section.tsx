"use client";

import * as React from "react";
import {
  toApiError,
  useAdminResetPassword,
  useCreateUser,
  useDeleteUser,
  useRestoreUser,
  useRoles,
  useUpdateUser,
  useUsers,
} from "@workspace/api-client";
import type { IamUser, Role, UserAddress } from "@workspace/types";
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
  PhoneNumberDisplay,
  PhoneNumberInput,
  type E164Number,
} from "@workspace/ui/components/phone";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";
import { Switch } from "@workspace/ui/components/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table";
import { useDictionary } from "@/hooks/useDictionary";

type UsersSectionProps = {
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  canRestore: boolean;
  canReadRoles: boolean;
};

type UserFormState = {
  name: string;
  phone: string;
  email: string;
  roleId: string;
  city: string;
  district: string;
  street: string;
  building: string;
  floor: string;
  apartment: string;
  landmark: string;
};

type CreateUserFormState = UserFormState & {
  password: string;
};

type EditUserFormState = UserFormState & {
  isActive: boolean;
};

const PAGE_SIZE = 10;

const emptyCreateForm = (): CreateUserFormState => ({
  name: "",
  phone: "",
  email: "",
  password: "",
  roleId: "",
  city: "",
  district: "",
  street: "",
  building: "",
  floor: "",
  apartment: "",
  landmark: "",
});

const emptyEditForm = (): EditUserFormState => ({
  name: "",
  phone: "",
  email: "",
  roleId: "",
  city: "",
  district: "",
  street: "",
  building: "",
  floor: "",
  apartment: "",
  landmark: "",
  isActive: true,
});

const mapUserToEditForm = (user: IamUser): EditUserFormState => ({
  name: user.name ?? "",
  phone: user.phone ?? "",
  email: user.email ?? "",
  roleId: user.role?.id ?? "",
  city: user.address?.city ?? "",
  district: user.address?.district ?? "",
  street: user.address?.street ?? "",
  building: user.address?.building ?? "",
  floor: user.address?.floor ?? "",
  apartment: user.address?.apartment ?? "",
  landmark: user.address?.landmark ?? "",
  isActive: user.isActive,
});

const buildAddress = (form: UserFormState): UserAddress | undefined => {
  const address: UserAddress = {};
  if (form.city.trim()) address.city = form.city.trim();
  if (form.district.trim()) address.district = form.district.trim();
  if (form.street.trim()) address.street = form.street.trim();
  if (form.building.trim()) address.building = form.building.trim();
  if (form.floor.trim()) address.floor = form.floor.trim();
  if (form.apartment.trim()) address.apartment = form.apartment.trim();
  if (form.landmark.trim()) address.landmark = form.landmark.trim();
  return Object.keys(address).length ? address : undefined;
};

const getErrorMessage = (error: unknown, fallback: string): string => {
  const normalized = toApiError(error);
  return normalized.message || fallback;
};

export function UsersSection({
  canCreate,
  canUpdate,
  canDelete,
  canRestore,
  canReadRoles,
}: UsersSectionProps) {
  const { t } = useDictionary();
  const showActions = canUpdate || canDelete;
  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const [roleFilter, setRoleFilter] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("");
  const [countryFilter, setCountryFilter] = React.useState("");
  const [createOpen, setCreateOpen] = React.useState(false);
  const [editOpen, setEditOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [deletingUser, setDeletingUser] = React.useState<IamUser | null>(null);
  const [resetPwOpen, setResetPwOpen] = React.useState(false);
  const [resetPwUser, setResetPwUser] = React.useState<IamUser | null>(null);
  const [resetPwValue, setResetPwValue] = React.useState("");
  const [editingUser, setEditingUser] = React.useState<IamUser | null>(null);
  const [createForm, setCreateForm] = React.useState<CreateUserFormState>(
    emptyCreateForm()
  );
  const [editForm, setEditForm] = React.useState<EditUserFormState>(emptyEditForm());
  const [feedbackError, setFeedbackError] = React.useState<string | null>(null);
  const [recentlyDeleted, setRecentlyDeleted] = React.useState<IamUser[]>([]);

  const usersQuery = useUsers({
    page,
    pageSize: PAGE_SIZE,
    search: search.trim() || undefined,
    roleId: roleFilter || undefined,
    isActive: statusFilter !== "" ? statusFilter === "true" : undefined,
    country: countryFilter.trim().toUpperCase() || undefined,
  });
  const rolesQuery = useRoles(
    { page: 1, pageSize: 100 },
    { enabled: canReadRoles }
  );

  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const deleteUser = useDeleteUser();
  const restoreUser = useRestoreUser();
  const adminResetPassword = useAdminResetPassword();

  const roles = React.useMemo<Role[]>(() => rolesQuery.data?.items ?? [], [rolesQuery.data]);
  const users = usersQuery.data?.items ?? [];
  const pagination = usersQuery.data?.pagination;

  const resetCreateForm = () => setCreateForm(emptyCreateForm());

  const openEditDialog = (user: IamUser) => {
    setFeedbackError(null);
    setEditingUser(user);
    setEditForm(mapUserToEditForm(user));
    setEditOpen(true);
  };

  const handleCreate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedbackError(null);

    try {
      await createUser.mutateAsync({
        name: createForm.name.trim(),
        phone: createForm.phone.trim() || undefined,
        password: createForm.password,
        email: createForm.email.trim(),
        roleId: createForm.roleId,
        address: buildAddress(createForm),
      });
      resetCreateForm();
      setCreateOpen(false);
    } catch (error) {
      setFeedbackError(getErrorMessage(error, t("iam.errors.save")));
    }
  };

  const handleUpdate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingUser) return;
    setFeedbackError(null);

    try {
      await updateUser.mutateAsync({
        id: editingUser.id,
        payload: {
          name: editForm.name.trim() || undefined,
          phone: editForm.phone.trim() || undefined,
          email: editForm.email.trim() || undefined,
          roleId: editForm.roleId || undefined,
          isActive: editForm.isActive,
          address: buildAddress(editForm),
        },
      });
      setEditOpen(false);
      setEditingUser(null);
    } catch (error) {
      setFeedbackError(getErrorMessage(error, t("iam.errors.save")));
    }
  };

  const openDeleteDialog = (user: IamUser) => {
    setFeedbackError(null);
    setDeletingUser(user);
    setDeleteOpen(true);
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetPwUser) return;
    setFeedbackError(null);
    try {
      await adminResetPassword.mutateAsync({ id: resetPwUser.id, newPassword: resetPwValue });
      setResetPwOpen(false);
      setResetPwUser(null);
      setResetPwValue("");
    } catch (error) {
      setFeedbackError(getErrorMessage(error, t("iam.errors.save")));
    }
  };

  const handleDelete = async () => {
    if (!deletingUser) return;
    setFeedbackError(null);
    try {
      const deleted = await deleteUser.mutateAsync(deletingUser.id);
      setDeleteOpen(false);
      setDeletingUser(null);
      setRecentlyDeleted((current) => {
        const filtered = current.filter((entry) => entry.id !== deleted.id);
        return [deleted, ...filtered].slice(0, 5);
      });
    } catch (error) {
      setFeedbackError(getErrorMessage(error, t("iam.errors.delete")));
    }
  };

  const handleRestore = async (userId: string) => {
    setFeedbackError(null);
    try {
      await restoreUser.mutateAsync(userId);
      setRecentlyDeleted((current) => current.filter((entry) => entry.id !== userId));
    } catch (error) {
      setFeedbackError(getErrorMessage(error, t("iam.errors.restore")));
    }
  };

  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader className="gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>{t("iam.users.title")}</CardTitle>
              <CardDescription>{t("iam.users.subtitle")}</CardDescription>
            </div>
            {canCreate && canReadRoles && (
              <Button
                onClick={() => {
                  setFeedbackError(null);
                  resetCreateForm();
                  setCreateOpen(true);
                }}
              >
                {t("iam.users.createAction")}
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
          <div className="flex flex-wrap gap-2">
            <Select
              value={roleFilter}
              onValueChange={(value) => {
                setPage(1);
                setRoleFilter(value === "_all" ? "" : value);
              }}
            >
              <SelectTrigger className="w-40">
                <SelectValue placeholder={t("iam.users.filters.allRoles")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="_all">{t("iam.users.filters.allRoles")}</SelectItem>
                {roles.map((role) => (
                  <SelectItem key={role.id} value={role.id}>
                    {role.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={statusFilter}
              onValueChange={(value) => {
                setPage(1);
                setStatusFilter(value === "_all" ? "" : value);
              }}
            >
              <SelectTrigger className="w-40">
                <SelectValue placeholder={t("iam.users.filters.allStatuses")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="_all">{t("iam.users.filters.allStatuses")}</SelectItem>
                <SelectItem value="true">{t("iam.users.status.active")}</SelectItem>
                <SelectItem value="false">{t("iam.users.status.inactive")}</SelectItem>
              </SelectContent>
            </Select>
            <Input
              value={countryFilter}
              onChange={(event) => {
                setPage(1);
                setCountryFilter(event.target.value);
              }}
              placeholder={t("iam.users.filters.countryPlaceholder")}
              className="w-44"
              maxLength={2}
            />
          </div>
        </CardHeader>
        <CardContent className="grid gap-4">
          {feedbackError && (
            <p className="text-sm text-destructive">{feedbackError}</p>
          )}
          {usersQuery.isError && (
            <p className="text-sm text-destructive">{t("iam.errors.load")}</p>
          )}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("iam.users.columns.name")}</TableHead>
                <TableHead>{t("iam.users.columns.phone")}</TableHead>
                <TableHead>{t("iam.users.columns.email")}</TableHead>
                <TableHead>{t("iam.users.columns.country")}</TableHead>
                <TableHead>{t("iam.users.columns.role")}</TableHead>
                <TableHead>{t("iam.users.columns.status")}</TableHead>
                {showActions && (
                  <TableHead className="text-right">
                    {t("iam.users.columns.actions")}
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {usersQuery.isLoading ? (
                <TableRow>
                  <TableCell
                    colSpan={showActions ? 7 : 6}
                    className="text-muted-foreground"
                  >
                    {t("iam.loading")}
                  </TableCell>
                </TableRow>
              ) : users.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={showActions ? 7 : 6}
                    className="text-muted-foreground"
                  >
                    {t("iam.empty")}
                  </TableCell>
                </TableRow>
              ) : (
                users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">{user.name}</TableCell>
                    <TableCell>
                      <PhoneNumberDisplay value={user.phone} />
                    </TableCell>
                    <TableCell className="text-muted-foreground">{user.email || "-"}</TableCell>
                    <TableCell>
                      {user.country ? (
                        <span className="inline-flex items-center gap-1.5">
                          <img
                            src={`https://purecatamphetamine.github.io/country-flag-icons/3x2/${user.country}.svg`}
                            alt={user.country}
                            className="h-3.5 w-5 rounded-sm object-cover"
                          />
                          <span className="text-xs font-mono">{user.country}</span>
                        </span>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>{user.role?.name || "-"}</TableCell>
                    <TableCell>
                      <Badge variant={user.isActive ? "default" : "secondary"}>
                        {user.isActive
                          ? t("iam.users.status.active")
                          : t("iam.users.status.inactive")}
                      </Badge>
                    </TableCell>
                    {showActions && (
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {canUpdate && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openEditDialog(user)}
                            >
                              {t("iam.actions.edit")}
                            </Button>
                          )}
                          {canDelete && (
                            <Button
                              size="sm"
                              variant="outline-destructive"
                              onClick={() => openDeleteDialog(user)}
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
      </Card>

      {canRestore && recentlyDeleted.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>{t("iam.users.recentlyDeletedTitle")}</CardTitle>
            <CardDescription>{t("iam.users.recentlyDeletedBody")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {recentlyDeleted.map((user) => (
              <div
                key={user.id}
                className="flex items-center justify-between rounded-md border px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{user.name}</p>
                  <PhoneNumberDisplay
                    value={user.phone}
                    className="text-xs text-muted-foreground"
                  />
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void handleRestore(user.id)}
                >
                  {t("iam.actions.restore")}
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t("iam.users.createTitle")}</DialogTitle>
            <DialogDescription>{t("iam.users.createDescription")}</DialogDescription>
          </DialogHeader>
          <form className="grid gap-4" onSubmit={handleCreate}>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="create-user-name">{t("iam.users.form.name")}</Label>
                <Input
                  id="create-user-name"
                  value={createForm.name}
                  onChange={(event) =>
                    setCreateForm((current) => ({ ...current, name: event.target.value }))
                  }
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="create-user-phone">{t("iam.users.form.phone")}</Label>
                <PhoneNumberInput
                  id="create-user-phone"
                  value={(createForm.phone || undefined) as E164Number | undefined}
                  onChange={(value) =>
                    setCreateForm((current) => ({ ...current, phone: value ?? "" }))
                  }
                />
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="create-user-email">{t("iam.users.form.email")}</Label>
                <Input
                  id="create-user-email"
                  value={createForm.email}
                  onChange={(event) =>
                    setCreateForm((current) => ({ ...current, email: event.target.value }))
                  }
                  type="email"
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="create-user-password">{t("iam.users.form.password")}</Label>
                <Input
                  id="create-user-password"
                  value={createForm.password}
                  onChange={(event) =>
                    setCreateForm((current) => ({ ...current, password: event.target.value }))
                  }
                  type="password"
                  minLength={6}
                  required
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label>{t("iam.users.form.role")}</Label>
              <Select
                value={createForm.roleId}
                onValueChange={(value) =>
                  setCreateForm((current) => ({ ...current, roleId: value }))
                }
                disabled={!canReadRoles || rolesQuery.isError}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("iam.users.form.rolePlaceholder")} />
                </SelectTrigger>
                <SelectContent>
                  {roles.map((role) => (
                    <SelectItem key={role.id} value={role.id}>
                      {role.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="create-user-city">{t("iam.users.form.city")}</Label>
                <Input
                  id="create-user-city"
                  value={createForm.city}
                  onChange={(event) =>
                    setCreateForm((current) => ({ ...current, city: event.target.value }))
                  }
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="create-user-district">{t("iam.users.form.district")}</Label>
                <Input
                  id="create-user-district"
                  value={createForm.district}
                  onChange={(event) =>
                    setCreateForm((current) => ({ ...current, district: event.target.value }))
                  }
                />
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="create-user-street">{t("iam.users.form.street")}</Label>
                <Input
                  id="create-user-street"
                  value={createForm.street}
                  onChange={(event) =>
                    setCreateForm((current) => ({ ...current, street: event.target.value }))
                  }
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="create-user-building">{t("iam.users.form.building")}</Label>
                <Input
                  id="create-user-building"
                  value={createForm.building}
                  onChange={(event) =>
                    setCreateForm((current) => ({ ...current, building: event.target.value }))
                  }
                />
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              <div className="grid gap-2">
                <Label htmlFor="create-user-floor">{t("iam.users.form.floor")}</Label>
                <Input
                  id="create-user-floor"
                  value={createForm.floor}
                  onChange={(event) =>
                    setCreateForm((current) => ({ ...current, floor: event.target.value }))
                  }
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="create-user-apartment">
                  {t("iam.users.form.apartment")}
                </Label>
                <Input
                  id="create-user-apartment"
                  value={createForm.apartment}
                  onChange={(event) =>
                    setCreateForm((current) => ({
                      ...current,
                      apartment: event.target.value,
                    }))
                  }
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="create-user-landmark">
                  {t("iam.users.form.landmark")}
                </Label>
                <Input
                  id="create-user-landmark"
                  value={createForm.landmark}
                  onChange={(event) =>
                    setCreateForm((current) => ({
                      ...current,
                      landmark: event.target.value,
                    }))
                  }
                />
              </div>
            </div>
            {feedbackError && (
              <p className="text-sm text-destructive">{feedbackError}</p>
            )}
            <DialogFooter>
              <Button
                variant="outline"
                type="button"
                onClick={() => setCreateOpen(false)}
              >
                {t("iam.actions.cancel")}
              </Button>
              <Button
                type="submit"
                disabled={createUser.isPending || !createForm.roleId}
              >
                {createUser.isPending ? t("iam.actions.saving") : t("iam.actions.create")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={resetPwOpen} onOpenChange={(open) => { setResetPwOpen(open); if (!open) { setResetPwUser(null); setResetPwValue(""); } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("iam.users.resetPasswordTitle")}</DialogTitle>
            <DialogDescription>
              {t("iam.users.resetPasswordDescription")}{" "}
              <span className="font-medium text-foreground">{resetPwUser?.name}</span>.
            </DialogDescription>
          </DialogHeader>
          <form className="grid gap-4" onSubmit={handleResetPassword}>
            <div className="grid gap-2">
              <Label htmlFor="reset-pw-input">{t("iam.users.form.newPassword")}</Label>
              <Input
                id="reset-pw-input"
                type="password"
                value={resetPwValue}
                onChange={(e) => setResetPwValue(e.target.value)}
                placeholder={t("iam.users.resetPasswordPlaceholder")}
                minLength={6}
                required
              />
              <p className="text-xs text-muted-foreground">{t("iam.users.passwordPolicy")}</p>
            </div>
            {feedbackError && <p className="text-sm text-destructive">{feedbackError}</p>}
            <DialogFooter>
              <Button variant="outline" type="button" onClick={() => setResetPwOpen(false)}>
                {t("iam.actions.cancel")}
              </Button>
              <Button type="submit" disabled={adminResetPassword.isPending || resetPwValue.length < 6}>
                {adminResetPassword.isPending ? t("iam.actions.saving") : t("iam.actions.resetPassword")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={(open) => { setDeleteOpen(open); if (!open) setDeletingUser(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("iam.users.deleteTitle")}</DialogTitle>
            <DialogDescription>
              {t("iam.users.deleteDescription")}{" "}
              <span className="font-medium text-foreground">{deletingUser?.name}</span>?
            </DialogDescription>
          </DialogHeader>
          {feedbackError && (
            <p className="text-sm text-destructive">{feedbackError}</p>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              type="button"
              onClick={() => { setDeleteOpen(false); setDeletingUser(null); }}
            >
              {t("iam.actions.cancel")}
            </Button>
            <Button
              variant="destructive"
              onClick={() => void handleDelete()}
              disabled={deleteUser.isPending}
            >
              {deleteUser.isPending ? t("iam.actions.deleting") : t("iam.actions.delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t("iam.users.editTitle")}</DialogTitle>
            <DialogDescription>{t("iam.users.editDescription")}</DialogDescription>
          </DialogHeader>
          <form className="grid gap-4" onSubmit={handleUpdate}>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="edit-user-name">{t("iam.users.form.name")}</Label>
                <Input
                  id="edit-user-name"
                  value={editForm.name}
                  onChange={(event) =>
                    setEditForm((current) => ({ ...current, name: event.target.value }))
                  }
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-user-phone">{t("iam.users.form.phone")}</Label>
                <PhoneNumberInput
                  id="edit-user-phone"
                  value={(editForm.phone || undefined) as E164Number | undefined}
                  onChange={(value) =>
                    setEditForm((current) => ({ ...current, phone: value ?? "" }))
                  }
                />
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="edit-user-email">{t("iam.users.form.email")}</Label>
                <Input
                  id="edit-user-email"
                  value={editForm.email}
                  onChange={(event) =>
                    setEditForm((current) => ({ ...current, email: event.target.value }))
                  }
                  type="email"
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label>{t("iam.users.form.role")}</Label>
                <Select
                  value={editForm.roleId}
                  onValueChange={(value) =>
                    setEditForm((current) => ({ ...current, roleId: value }))
                  }
                  disabled={!canReadRoles || rolesQuery.isError}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t("iam.users.form.rolePlaceholder")} />
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((role) => (
                      <SelectItem key={role.id} value={role.id}>
                        {role.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="edit-user-city">{t("iam.users.form.city")}</Label>
                <Input
                  id="edit-user-city"
                  value={editForm.city}
                  onChange={(event) =>
                    setEditForm((current) => ({ ...current, city: event.target.value }))
                  }
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-user-district">{t("iam.users.form.district")}</Label>
                <Input
                  id="edit-user-district"
                  value={editForm.district}
                  onChange={(event) =>
                    setEditForm((current) => ({ ...current, district: event.target.value }))
                  }
                />
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="edit-user-street">{t("iam.users.form.street")}</Label>
                <Input
                  id="edit-user-street"
                  value={editForm.street}
                  onChange={(event) =>
                    setEditForm((current) => ({ ...current, street: event.target.value }))
                  }
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-user-building">{t("iam.users.form.building")}</Label>
                <Input
                  id="edit-user-building"
                  value={editForm.building}
                  onChange={(event) =>
                    setEditForm((current) => ({ ...current, building: event.target.value }))
                  }
                />
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              <div className="grid gap-2">
                <Label htmlFor="edit-user-floor">{t("iam.users.form.floor")}</Label>
                <Input
                  id="edit-user-floor"
                  value={editForm.floor}
                  onChange={(event) =>
                    setEditForm((current) => ({ ...current, floor: event.target.value }))
                  }
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-user-apartment">
                  {t("iam.users.form.apartment")}
                </Label>
                <Input
                  id="edit-user-apartment"
                  value={editForm.apartment}
                  onChange={(event) =>
                    setEditForm((current) => ({
                      ...current,
                      apartment: event.target.value,
                    }))
                  }
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-user-landmark">
                  {t("iam.users.form.landmark")}
                </Label>
                <Input
                  id="edit-user-landmark"
                  value={editForm.landmark}
                  onChange={(event) =>
                    setEditForm((current) => ({
                      ...current,
                      landmark: event.target.value,
                    }))
                  }
                />
              </div>
            </div>
            <div className="flex items-center justify-between rounded-md border px-3 py-2">
              <Label htmlFor="edit-user-active">{t("iam.users.form.isActive")}</Label>
              <Switch
                id="edit-user-active"
                checked={editForm.isActive}
                onCheckedChange={(checked) =>
                  setEditForm((current) => ({ ...current, isActive: checked }))
                }
              />
            </div>

            {/* Inline reset password */}
            {editingUser && (
              <div className="rounded-md border px-3 py-3 space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-sm">{t("iam.users.resetPasswordTitle")}</Label>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setResetPwUser(editingUser);
                      setResetPwValue("");
                      setResetPwOpen(true);
                    }}
                  >
                    {t("iam.actions.resetPassword")}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">{t("iam.users.passwordPolicy")}</p>
              </div>
            )}

            {feedbackError && (
              <p className="text-sm text-destructive">{feedbackError}</p>
            )}
            <DialogFooter>
              <Button variant="outline" type="button" onClick={() => setEditOpen(false)}>
                {t("iam.actions.cancel")}
              </Button>
              <Button type="submit" disabled={updateUser.isPending}>
                {updateUser.isPending ? t("iam.actions.saving") : t("iam.actions.save")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
