"use client";

import * as React from "react";
import Link from "next/link";
import { KeyRound, ShieldCheck } from "lucide-react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import { AuthFormCard } from "@/components/auth/AuthFormCard";
import { resetPassword } from "@/lib/auth/auth-service";
import { isRateLimited, retryAfterMinutes } from "@/lib/http-error";
import { useDictionary } from "@/hooks/useDictionary";
import type { SupportedLocale } from "@workspace/i18n";

export function ResetPasswordForm() {
  const { t, tp } = useDictionary();
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const locale = (params?.lang as SupportedLocale) || "en";
  const token = searchParams?.get("token") ?? "";

  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(false);
  const [success, setSuccess] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (password !== confirm) {
      setError(t("auth.passwordMismatch"));
      return;
    }

    setIsLoading(true);
    try {
      await resetPassword({ token, password });
      setSuccess(true);
      // Redirect to login after a short delay
      setTimeout(() => {
        router.push(`/${locale}/login`);
      }, 2500);
    } catch (err: unknown) {
      if (isRateLimited(err)) {
        setError(tp("auth.rateLimited", { minutes: retryAfterMinutes(err) }));
      } else {
        setError(t("auth.resetPasswordError"));
      }
    } finally {
      setIsLoading(false);
    }
  };

  // No token in URL → show error immediately
  if (!token) {
    return (
      <AuthFormCard
        badge={t("auth.resetPasswordTitle")}
        badgeIcon={ShieldCheck}
        title={t("auth.resetPasswordTitle")}
        description={t("auth.resetPasswordSubtitle")}
        footer={
          <p>
            <Link
              href={`/${locale}/login`}
              className="font-medium text-primary transition-colors hover:text-primary/80"
            >
              {t("auth.backToLogin")}
            </Link>
          </p>
        }
      >
        <p className="rounded-xl border border-destructive/25 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {t("auth.resetPasswordError")}
        </p>
      </AuthFormCard>
    );
  }

  return (
    <AuthFormCard
      badge={t("auth.resetPasswordTitle")}
      badgeIcon={ShieldCheck}
      title={t("auth.resetPasswordTitle")}
      description={t("auth.resetPasswordSubtitle")}
      footer={
        <p>
          <Link
            href={`/${locale}/login`}
            className="font-medium text-primary transition-colors hover:text-primary/80"
          >
            {t("auth.backToLogin")}
          </Link>
        </p>
      }
    >
      {success ? (
        <p className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-400">
          {t("auth.resetPasswordSuccess")}
        </p>
      ) : (
        <form className="grid gap-4" onSubmit={handleSubmit}>
          <div className="grid gap-2">
            <Label
              htmlFor="password"
              className="inline-flex items-center gap-2"
            >
              <KeyRound className="size-4 text-primary" />
              {t("auth.newPasswordLabel")}
            </Label>
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              placeholder={t("auth.newPasswordPlaceholder")}
              className="h-12 rounded-xl border-border/70 bg-background/80"
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label
              htmlFor="confirm"
              className="inline-flex items-center gap-2"
            >
              <KeyRound className="size-4 text-primary" />
              {t("auth.confirmNewPasswordLabel")}
            </Label>
            <Input
              id="confirm"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={confirm}
              placeholder={t("auth.newPasswordPlaceholder")}
              className="h-12 rounded-xl border-border/70 bg-background/80"
              onChange={(event) => setConfirm(event.target.value)}
            />
          </div>
          {error ? (
            <p className="rounded-xl border border-destructive/25 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <Button
            type="submit"
            disabled={isLoading}
            className="h-12 rounded-xl text-sm font-semibold shadow-lg shadow-primary/20"
          >
            <ShieldCheck className="size-4" />
            {isLoading
              ? t("auth.resetPasswordLoading")
              : t("auth.resetPasswordAction")}
          </Button>
        </form>
      )}
    </AuthFormCard>
  );
}
