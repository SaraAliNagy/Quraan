"use client";

import * as React from "react";
import Link from "next/link";
import {
  AtSign,
  KeyRound,
  LogIn,
  PhoneCall,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useIpCountry } from "@/hooks/useIpCountry";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import {
  PhoneNumberInput,
  type E164Number,
} from "@workspace/ui/components/phone";
import { toApiError } from "@workspace/api-client";
import { AuthFormCard } from "@/components/auth/AuthFormCard";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { useDictionary } from "@/hooks/useDictionary";
import { useAuth } from "@/lib/auth/auth-context";
import { canAccessDashboard } from "@/lib/auth/capabilities";
import type { SupportedLocale } from "@workspace/i18n";

export function SignupForm() {
  const { register, googleAuth, status } = useAuth();
  const { t } = useDictionary();
  const params = useParams();
  const router = useRouter();
  const locale = (params?.lang as SupportedLocale) || "en";
  const ipCountry = useIpCountry();
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState<E164Number | undefined>(undefined);
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const isLoading = status === "loading";

  const handleGoogleSuccess = async (accessToken: string) => {
    const user = await googleAuth({ accessToken });
    if (user) {
      router.push(
        canAccessDashboard(user) ? `/${locale}/dashboard` : `/${locale}`
      );
      return;
    }
    setError(t("auth.googleError"));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError(t("auth.passwordMismatch"));
      return;
    }

    try {
      const user = await register({
        name,
        phone: phone ?? undefined,
        email: email.trim(),
        password,
      });
      if (user) {
        router.push(
          canAccessDashboard(user) ? `/${locale}/dashboard` : `/${locale}`
        );
        return;
      }
      setError(t("auth.signupError"));
    } catch (err) {
      const apiError = toApiError(err);
      // 409 → the email or phone is already registered.
      if (apiError.status === 409) {
        setError(t("auth.accountExists"));
        return;
      }
      setError(t("auth.signupError"));
    }
  };

  return (
    <AuthFormCard
      badge={t("navigation.signup")}
      title={t("auth.signupTitle")}
      description={t("auth.signupSubtitle")}
      badgeIcon={ShieldCheck}
      footer={
        <p>
          {t("auth.haveAccountPrompt")}{" "}
          <Link
            href={`/${locale}/login`}
            className="font-medium text-primary transition-colors hover:text-primary/80"
          >
            {t("navigation.login")}
          </Link>
        </p>
      }
    >
      <form className="grid gap-4" onSubmit={handleSubmit}>
        <div className="grid gap-2">
          <Label htmlFor="name" className="inline-flex items-center gap-2">
            <UserRound className="size-4 text-primary" />
            {t("auth.nameLabel")}
          </Label>
          <Input
            id="name"
            type="text"
            autoComplete="name"
            required
            value={name}
            placeholder={t("auth.namePlaceholder")}
            className="h-12 rounded-xl border-border/70 bg-background/80"
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="phone" className="inline-flex items-center gap-2">
            <PhoneCall className="size-4 text-primary" />
            {t("auth.phoneLabel")}
            <span className="text-xs font-normal text-muted-foreground">({t("common.optional")})</span>
          </Label>
          <PhoneNumberInput
            // Remount when the IP-detected country resolves so the new
            // defaultCountry takes effect (react-phone-number-input only
            // reads defaultCountry on mount).
            key={ipCountry ?? "default"}
            id="phone"
            autoComplete="tel"
            value={phone}
            defaultCountry={(ipCountry ?? undefined) as any}
            placeholder={t("auth.phonePlaceholder")}
            className="h-12 rounded-xl border-border/70 bg-background/80"
            onChange={setPhone}
          />
        </div>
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
        <div className="grid gap-2">
          <Label
            htmlFor="password"
            className="inline-flex items-center gap-2"
          >
            <KeyRound className="size-4 text-primary" />
            {t("auth.passwordLabel")}
          </Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            required
            value={password}
            placeholder={t("auth.passwordPlaceholder")}
            className="h-12 rounded-xl border-border/70 bg-background/80"
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
        <div className="grid gap-2">
          <Label
            htmlFor="confirmPassword"
            className="inline-flex items-center gap-2"
          >
            <KeyRound className="size-4 text-primary" />
            {t("auth.confirmPasswordLabel")}
          </Label>
          <Input
            id="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            value={confirmPassword}
            placeholder={t("auth.confirmPasswordPlaceholder")}
            className="h-12 rounded-xl border-border/70 bg-background/80"
            onChange={(event) => setConfirmPassword(event.target.value)}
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
          <LogIn className="size-4" />
          {isLoading ? t("auth.signupLoading") : t("auth.signupAction")}
        </Button>

        <div className="relative my-1">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-border/60" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-3 text-muted-foreground">
              {t("auth.orContinueWith")}
            </span>
          </div>
        </div>

        <GoogleSignInButton
          onSuccess={handleGoogleSuccess}
          onError={() => setError(t("auth.googleError"))}
          label={t("auth.googleSignIn")}
        />
      </form>
    </AuthFormCard>
  );
}
