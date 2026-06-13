"use client";

import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";
import { useDictionary } from "@/hooks/useDictionary";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  unansweredCount: number;
  isSubmitting: boolean;
  onConfirm: () => void;
};

export function SubmitConfirmDialog({
  open,
  onOpenChange,
  unansweredCount,
  isSubmitting,
  onConfirm,
}: Props) {
  const { t, tp } = useDictionary();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("quiz.submitConfirm.title")}</DialogTitle>
          <DialogDescription>{t("quiz.submitConfirm.description")}</DialogDescription>
        </DialogHeader>

        {unansweredCount > 0 && (
          <p className="rounded-md border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-sm text-amber-700 dark:text-amber-300">
            {tp("quiz.submitConfirm.unanswered", { count: unansweredCount })}
          </p>
        )}

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            {t("quiz.submitConfirm.cancel")}
          </Button>
          <Button onClick={onConfirm} disabled={isSubmitting}>
            {isSubmitting ? t("quiz.play.submitting") : t("quiz.submitConfirm.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
