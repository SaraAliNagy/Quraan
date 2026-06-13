"use client";

import * as React from "react";
import Link from "next/link";
import { AtSign, KeyRound, LogIn, PhoneCall } from "lucide-react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useIpCountry } from "@/hooks/useIpCountry";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import {
  PhoneNumberInput,
  type E164Number,
} from "@workspace/ui/components/phone";
import { cn } from "@workspace/ui/lib/utils";
import { AuthFormCard } from "@/components/auth/AuthFormCard";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { useAuth } from "@/lib/auth/auth-context";
import { canAccessDashboard } from "@/lib/auth/capabilities";
import { useDictionary } from "@/hooks/useDictionary";
import type { SupportedLocale } from "@workspace/i18n";

type LoginMode = "phone" | "email";

export function LoginForm() {
  const { login, googleAuth, status } = useAuth();
  const { t } = useDictionary();
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const locale = (params?.lang as SupportedLocale) || "en";

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const getRedirectUrl = (user: any) => {
    const returnTo = searchParams.get("returnTo");
    if (returnTo) return returnTo;
    return canAccessDashboard(user) ? `/${locale}/dashboard` : `/${locale}`;
  };
  const ipCountry = useIpCountry();
  const [mode, setMode] = React.useState<LoginMode>("email");
  const [phone, setPhone] = React.useState<E164Number | undefined>(undefined);
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const isLoading = status === "loading";

  const handleGoogleSuccess = async (accessToken: string) => {
    const user = await googleAuth({ accessToken });
    if (user) {
      router.push(getRedirectUrl(user));
      return;
    }
    setError(t("auth.googleError"));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const identifier =
      mode === "phone" ? phone ?? "" : email.trim().toLowerCase();
    if (!identifier) {
      setError(t("auth.loginError"));
      return;
    }
    const user = await login({ identifier, password });
    if (user) {
      router.push(getRedirectUrl(user));
      return;
    }
    setError(t("auth.loginError"));
  };

  return (
    <AuthFormCard
      badge={t("navigation.login")}
      title={t("auth.loginTitle")}
      description={t("auth.loginSubtitle")}
      footer={
        <p>
          {t("auth.noAccountPrompt")}{" "}
          <Link
            href={`/${locale}/signup`}
            className="font-medium text-primary transition-colors hover:text-primary/80"
          >
            {t("navigation.signup")}
          </Link>
        </p>
      }
    >
      <form className="grid gap-4" onSubmit={handleSubmit}>
        <LoginModeTabs mode={mode} onChange={setMode} />
        {mode === "phone" ? (
          <div className="grid gap-2">
            <Label htmlFor="phone" className="inline-flex items-center gap-2">
              <PhoneCall className="size-4 text-primary" />
              {t("auth.phoneLabel")}
            </Label>
            <PhoneNumberInput
              // Remount when the IP-detected country resolves so the new
              // defaultCountry takes effect (react-phone-number-input only
              // reads defaultCountry on mount).
              key={ipCountry ?? "default"}
              id="phone"
              autoComplete="username"
              required
              value={phone}
              defaultCountry={(ipCountry ?? undefined) as any}
              placeholder={t("auth.phonePlaceholder")}
              className="h-12 rounded-xl border-border/70 bg-background/80"
              onChange={setPhone}
            />
          </div>
        ) : (
          <div className="grid gap-2">
            <Label htmlFor="email" className="inline-flex items-center gap-2">
              <AtSign className="size-4 text-primary" />
              {t("auth.emailLabel")}
            </Label>
            <Input
              id="email"
              type="email"
              autoComplete="username"
              required
              value={email}
              placeholder={t("auth.emailPlaceholder")}
              className="h-12 rounded-xl border-border/70 bg-background/80"
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
        )}
        <div className="grid gap-2">
          <div className="flex items-center justify-between">
            <Label
              htmlFor="password"
              className="inline-flex items-center gap-2"
            >
              <KeyRound className="size-4 text-primary" />
              {t("auth.passwordLabel")}
            </Label>
            <Link
              href={`/${locale}/forgot-password`}
              className="text-xs text-muted-foreground transition-colors hover:text-primary"
            >
              {t("auth.forgotPassword")}
            </Link>
          </div>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            placeholder={t("auth.passwordPlaceholder")}
            className="h-12 rounded-xl border-border/70 bg-background/80"
            onChange={(event) => setPassword(event.target.value)}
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
          {isLoading ? t("auth.loading") : t("auth.loginAction")}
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

function LoginModeTabs({
  mode,
  onChange,
}: {
  mode: LoginMode;
  onChange: (mode: LoginMode) => void;
}) {
  const { t } = useDictionary();
  return (
    <div
      role="tablist"
      className="grid grid-cols-2 gap-1 rounded-xl border border-border/70 bg-muted/40 p-1"
    >
      <TabButton
        active={mode === "email"}
        onClick={() => onChange("email")}
        icon={<AtSign className="size-4" />}
      >
        {t("auth.emailLabel")}
      </TabButton>
      <TabButton
        active={mode === "phone"}
        onClick={() => onChange("phone")}
        icon={<PhoneCall className="size-4" />}
      >
        {t("auth.phoneLabel")}
      </TabButton>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
        active
          ? "bg-background text-foreground shadow-sm"
          : "text-muted-foreground hover:text-foreground"
      )}
    >
      {icon}
      {children}
    </button>
  );
}
