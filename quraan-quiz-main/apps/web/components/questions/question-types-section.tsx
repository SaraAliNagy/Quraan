"use client";

import * as React from "react";
import {
  toApiError,
  useCreateQuestionType,
  useDeleteQuestionType,
  useQuestionTypes,
  useUpdateQuestionType,
} from "@workspace/api-client";
import type { LocalizedText, QuestionType } from "@workspace/types";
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
import { useDictionary } from "@/hooks/useDictionary";

type QuestionTypesSectionProps = {
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
};

type QuestionTypeFormState = {
  name: LocalizedText;
};

const PAGE_SIZE = 10;

const emptyForm = (): QuestionTypeFormState => ({
  name: { ar: "", en: "" },
});

const getErrorMessage = (error: unknown, fallback: string): string => {
  const normalized = toApiError(error);
  return normalized.message || fallback;
};

export function QuestionTypesSection({
  canCreate,
  canUpdate,
  canDelete,
}: QuestionTypesSectionProps) {
  const { t } = useDictionary();
  const showActions = canUpdate || canDelete;
  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const [createOpen, setCreateOpen] = React.useState(false);
  const [editOpen, setEditOpen] = React.useState(false);
  const [editingQuestionType, setEditingQuestionType] =
    React.useState<QuestionType | null>(null);
  const [createForm, setCreateForm] = React.useState<QuestionTypeFormState>(
    emptyForm()
  );
  const [editForm, setEditForm] = React.useState<QuestionTypeFormState>(emptyForm());
  const [feedbackError, setFeedbackError] = React.useState<string | null>(null);

  const questionTypesQuery = useQuestionTypes({
    page,
    pageSize: PAGE_SIZE,
    search: search.trim() || undefined,
  });
  const createQuestionType = useCreateQuestionType();
  const updateQuestionType = useUpdateQuestionType();
  const deleteQuestionType = useDeleteQuestionType();

  const questionTypes = questionTypesQuery.data?.items ?? [];
  const pagination = questionTypesQuery.data?.pagination;

  const openEditDialog = (questionType: QuestionType) => {
    setFeedbackError(null);
    setEditingQuestionType(questionType);
    setEditForm({ name: { ...questionType.name } });
    setEditOpen(true);
  };

  const validateForm = (form: QuestionTypeFormState): string | null => {
    if (!form.name.ar.trim() || !form.name.en.trim()) {
      return t("questionBank.errors.bilingualRequired");
    }
    return null;
  };

  const handleCreate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedbackError(null);

    const validationError = validateForm(createForm);
    if (validationError) {
      setFeedbackError(validationError);
      return;
    }

    try {
      await createQuestionType.mutateAsync({
        name: {
          ar: createForm.name.ar.trim(),
          en: createForm.name.en.trim(),
        },
      });
      setCreateForm(emptyForm());
      setCreateOpen(false);
    } catch (error) {
      setFeedbackError(getErrorMessage(error, t("iam.errors.save")));
    }
  };

  const handleUpdate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingQuestionType) return;

    setFeedbackError(null);
    const validationError = validateForm(editForm);
    if (validationError) {
      setFeedbackError(validationError);
      return;
    }

    try {
      await updateQuestionType.mutateAsync({
        id: editingQuestionType.id,
        payload: {
          name: {
            ar: editForm.name.ar.trim(),
            en: editForm.name.en.trim(),
          },
        },
      });
      setEditOpen(false);
      setEditingQuestionType(null);
    } catch (error) {
      setFeedbackError(getErrorMessage(error, t("iam.errors.save")));
    }
  };

  const handleDelete = async (questionType: QuestionType) => {
    if (!window.confirm(t("questionBank.questionTypes.confirmDelete"))) {
      return;
    }

    setFeedbackError(null);
    try {
      await deleteQuestionType.mutateAsync(questionType.id);
    } catch (error) {
      setFeedbackError(getErrorMessage(error, t("iam.errors.delete")));
    }
  };

  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader className="gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>{t("questionBank.questionTypes.title")}</CardTitle>
              <CardDescription>
                {t("questionBank.questionTypes.subtitle")}
              </CardDescription>
            </div>
            {canCreate && (
              <Button
                onClick={() => {
                  setFeedbackError(null);
                  setCreateForm(emptyForm());
                  setCreateOpen(true);
                }}
              >
                {t("questionBank.questionTypes.createAction")}
              </Button>
            )}
          </div>
          <Input
            value={search}
            onChange={(event) => {
              setPage(1);
              setSearch(event.target.value);
            }}
            placeholder={t("questionBank.searchPlaceholder")}
          />
        </CardHeader>
        <CardContent className="grid gap-4">
          {feedbackError && <p className="text-sm text-destructive">{feedbackError}</p>}
          {questionTypesQuery.isError && (
            <p className="text-sm text-destructive">{t("iam.errors.load")}</p>
          )}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("questionBank.questionTypes.columns.arabicName")}</TableHead>
                <TableHead>{t("questionBank.questionTypes.columns.englishName")}</TableHead>
                {showActions && (
                  <TableHead className="text-right">
                    {t("questionBank.questionTypes.columns.actions")}
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {questionTypesQuery.isLoading ? (
                <TableRow>
                  <TableCell
                    colSpan={showActions ? 3 : 2}
                    className="text-muted-foreground"
                  >
                    {t("questionBank.loading")}
                  </TableCell>
                </TableRow>
              ) : questionTypes.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={showActions ? 3 : 2}
                    className="text-muted-foreground"
                  >
                    {t("questionBank.empty")}
                  </TableCell>
                </TableRow>
              ) : (
                questionTypes.map((questionType) => (
                  <TableRow key={questionType.id}>
                    <TableCell className="font-medium">{questionType.name.ar}</TableCell>
                    <TableCell>{questionType.name.en}</TableCell>
                    {showActions && (
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {canUpdate && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openEditDialog(questionType)}
                            >
                              {t("iam.actions.edit")}
                            </Button>
                          )}
                          {canDelete && (
                            <Button
                              size="sm"
                              variant="outline-destructive"
                              onClick={() => void handleDelete(questionType)}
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
              {t("iam.pagination.page")} {pagination?.page ?? 1}/
              {pagination?.totalPages ?? 1}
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

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{t("questionBank.questionTypes.createTitle")}</DialogTitle>
            <DialogDescription>
              {t("questionBank.questionTypes.createDescription")}
            </DialogDescription>
          </DialogHeader>
          <form className="grid gap-4" onSubmit={handleCreate}>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="question-type-create-ar">
                  {t("questionBank.questionTypes.form.arabicName")}
                </Label>
                <Input
                  id="question-type-create-ar"
                  value={createForm.name.ar}
                  onChange={(event) =>
                    setCreateForm((current) => ({
                      ...current,
                      name: { ...current.name, ar: event.target.value },
                    }))
                  }
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="question-type-create-en">
                  {t("questionBank.questionTypes.form.englishName")}
                </Label>
                <Input
                  id="question-type-create-en"
                  value={createForm.name.en}
                  onChange={(event) =>
                    setCreateForm((current) => ({
                      ...current,
                      name: { ...current.name, en: event.target.value },
                    }))
                  }
                  required
                />
              </div>
            </div>
            {feedbackError && <p className="text-sm text-destructive">{feedbackError}</p>}
            <DialogFooter>
              <Button variant="outline" type="button" onClick={() => setCreateOpen(false)}>
                {t("iam.actions.cancel")}
              </Button>
              <Button type="submit" disabled={createQuestionType.isPending}>
                {createQuestionType.isPending
                  ? t("iam.actions.saving")
                  : t("iam.actions.create")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{t("questionBank.questionTypes.editTitle")}</DialogTitle>
            <DialogDescription>
              {t("questionBank.questionTypes.editDescription")}
            </DialogDescription>
          </DialogHeader>
          <form className="grid gap-4" onSubmit={handleUpdate}>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="question-type-edit-ar">
                  {t("questionBank.questionTypes.form.arabicName")}
                </Label>
                <Input
                  id="question-type-edit-ar"
                  value={editForm.name.ar}
                  onChange={(event) =>
                    setEditForm((current) => ({
                      ...current,
                      name: { ...current.name, ar: event.target.value },
                    }))
                  }
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="question-type-edit-en">
                  {t("questionBank.questionTypes.form.englishName")}
                </Label>
                <Input
                  id="question-type-edit-en"
                  value={editForm.name.en}
                  onChange={(event) =>
                    setEditForm((current) => ({
                      ...current,
                      name: { ...current.name, en: event.target.value },
                    }))
                  }
                  required
                />
              </div>
            </div>
            {feedbackError && <p className="text-sm text-destructive">{feedbackError}</p>}
            <DialogFooter>
              <Button variant="outline" type="button" onClick={() => setEditOpen(false)}>
                {t("iam.actions.cancel")}
              </Button>
              <Button type="submit" disabled={updateQuestionType.isPending}>
                {updateQuestionType.isPending
                  ? t("iam.actions.saving")
                  : t("iam.actions.save")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
