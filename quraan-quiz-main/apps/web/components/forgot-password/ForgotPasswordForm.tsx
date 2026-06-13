"use client";

import * as React from "react";
import Link from "next/link";
import { AtSign, KeyRound, Send } from "lucide-react";
import { useParams } from "next/navigation";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import { AuthFormCard } from "@/components/auth/AuthFormCard";
import { forgotPassword } from "@/lib/auth/auth-service";
import { isRateLimited, retryAfterMinutes } from "@/lib/http-error";
import { useDictionary } from "@/hooks/useDictionary";
import type { SupportedLocale } from "@workspace/i18n";

export function ForgotPasswordForm() {
  const { t, tp } = useDictionary();
  const params = useParams();
  const locale = (params?.lang as SupportedLocale) || "en";
  const [email, setEmail] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(false);
  const [success, setSuccess] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      await forgotPassword({ email: email.trim().toLowerCase() });
      setSuccess(true);
    } catch (err: unknown) {
      if (isRateLimited(err)) {
        setError(tp("auth.rateLimited", { minutes: retryAfterMinutes(err) }));
      } else {
        setError(t("auth.forgotPasswordError"));
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthFormCard
      badge={t("auth.forgotPassword")}
      badgeIcon={KeyRound}
      title={t("auth.forgotPasswordTitle")}
      description={t("auth.forgotPasswordSubtitle")}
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
          {t("auth.forgotPasswordSuccess")}
        </p>
      ) : (
        <form className="grid gap-4" onSubmit={handleSubmit}>
          <div className="grid gap-2">
            <Label htmlFor="email" className="inline-flex items-center gap-2">
              <AtSign className="size-4 text-primary" />
              {t("auth.emailLabel")}
            </Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              placeholder={t("auth.emailPlaceholder")}
              className="h-12 rounded-xl border-border/70 bg-background/80"
              onChange={(event) => setEmail(event.target.value)}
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
            <Send className="size-4" />
            {isLoading
              ? t("auth.forgotPasswordLoading")
              : t("auth.forgotPasswordAction")}
          </Button>
        </form>
      )}
    </AuthFormCard>
  );
}
