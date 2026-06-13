"use client";

import * as React from "react";
import { toApiError, useBulkImportQuestions } from "@workspace/api-client";
import type { BulkImportQuestionsResult, ImportQuestionRow } from "@workspace/types";
import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";
import { Input } from "@workspace/ui/components/input";
import { parseCsv } from "@/lib/csv";
import { useDictionary } from "@/hooks/useDictionary";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function ImportQuestionsDialog({ open, onOpenChange }: Props) {
  const { t, tp } = useDictionary();
  const bulkImport = useBulkImportQuestions();
  const [rows, setRows] = React.useState<ImportQuestionRow[]>([]);
  const [fileName, setFileName] = React.useState<string>("");
  const [error, setError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<BulkImportQuestionsResult | null>(
    null
  );

  // Reset state whenever the dialog is (re)opened.
  React.useEffect(() => {
    if (!open) return;
    setRows([]);
    setFileName("");
    setError(null);
    setResult(null);
  }, [open]);

  const handleFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setResult(null);
    const file = event.target.files?.[0];
    if (!file) {
      setRows([]);
      setFileName("");
      return;
    }
    setFileName(file.name);
    try {
      const text = await file.text();
      const parsed = parseCsv(text) as ImportQuestionRow[];
      if (parsed.length === 0) {
        setError(t("questionBank.questions.importNoRows"));
        setRows([]);
        return;
      }
      setRows(parsed);
    } catch {
      setError(t("questionBank.questions.importNoRows"));
      setRows([]);
    }
  };

  const handleImport = async () => {
    if (rows.length === 0) return;
    setError(null);
    try {
      const response = await bulkImport.mutateAsync({ items: rows });
      setResult(response);
    } catch (err) {
      setError(toApiError(err).message || t("iam.errors.save"));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("questionBank.questions.importTitle")}</DialogTitle>
          <DialogDescription>
            {t("questionBank.questions.importDescription")}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4">
          <Input type="file" accept=".csv,text/csv" onChange={handleFile} />
          {fileName ? (
            <p className="text-xs text-muted-foreground">{fileName}</p>
          ) : null}

          {error ? <p className="text-sm text-destructive">{error}</p> : null}

          {result ? (
            <div className="grid gap-2 rounded-lg border p-3 text-sm">
              <p className="font-medium">
                {tp("questionBank.questions.importResult", {
                  created: result.created,
                  failed: result.failed.length,
                })}
              </p>
              {result.failed.length > 0 ? (
                <ul className="max-h-48 space-y-1 overflow-y-auto text-xs text-destructive">
                  {result.failed.map((failure) => (
                    <li key={failure.row}>
                      {tp("questionBank.questions.importRowError", {
                        row: failure.row,
                        error: failure.error,
                      })}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            type="button"
            onClick={() => onOpenChange(false)}
          >
            {t("iam.actions.cancel")}
          </Button>
          <Button
            type="button"
            onClick={() => void handleImport()}
            disabled={rows.length === 0 || bulkImport.isPending}
          >
            {bulkImport.isPending
              ? t("questionBank.questions.importing")
              : t("questionBank.questions.importSubmit")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
