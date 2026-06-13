"use client";

import * as React from "react";
import { AtSign, PhoneCall } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import {
  PhoneNumberInput,
  type E164Number,
} from "@workspace/ui/components/phone";
import { cn } from "@workspace/ui/lib/utils";
import {
  toApiError,
  useSubmitWithLogin,
  useSubmitWithRegistration,
} from "@workspace/api-client";
import type {
  SaveQuizAnswersRequest,
  SubmitWithAuthResponse,
} from "@workspace/types";
import { useDictionary } from "@/hooks/useDictionary";

type Mode = "signup" | "login";
type LoginMode = "phone" | "email";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  attemptId: string;
  answers: SaveQuizAnswersRequest["answers"];
  onSuccess: (response: SubmitWithAuthResponse) => void;
  /** Optional initial mode (defaults to signup). */
  initialMode?: Mode;
};

export function AuthPromptModal({
  open,
  onOpenChange,
  attemptId,
  answers,
  onSuccess,
  initialMode = "signup",
}: Props) {
  const { t } = useDictionary();
  const [mode, setMode] = React.useState<Mode>(initialMode);
  const [loginMode, setLoginMode] = React.useState<LoginMode>("email");
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState<E164Number | undefined>(undefined);
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const submitWithRegistration = useSubmitWithRegistration();
  const submitWithLogin = useSubmitWithLogin();
  const isSubmitting =
    submitWithRegistration.isPending || submitWithLogin.isPending;

  // NOTE: don't reset the error on every `mode` change — the 409 handler below
  // switches to login mode AND sets the "already registered" message in the same
  // update, so an effect keyed on `mode` would clobber that message. Manual tab
  // switches clear the error explicitly in their onClick handlers instead.

  // Reset state when the dialog reopens.
  React.useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    setError(null);
  }, [open, initialMode]);

  const handleSignup = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    try {
      const response = await submitWithRegistration.mutateAsync({
        id: attemptId,
        payload: { name, phone: phone ?? undefined, email: email.trim(), password, answers },
      });
      onSuccess(response);
    } catch (err) {
      const apiError = toApiError(err);
      if (apiError.status === 409) {
        // Email or phone already exists — keep the user on the signup form and
        // surface the warning (they can use the "Sign in" link if they want).
        setError(t("quiz.authPrompt.accountExists"));
        return;
      }
      setError(apiError.message || t("quiz.authPrompt.registerFailed"));
    }
  };

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const identifier =
      loginMode === "phone" ? phone ?? "" : email.trim().toLowerCase();
    if (!identifier) {
      setError(t("quiz.authPrompt.loginFailed"));
      return;
    }
    try {
      const response = await submitWithLogin.mutateAsync({
        id: attemptId,
        payload: { identifier, password, answers },
      });
      onSuccess(response);
    } catch (err) {
      const apiError = toApiError(err);
      setError(apiError.message || t("quiz.authPrompt.loginFailed"));
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !isSubmitting && onOpenChange(next)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {mode === "signup"
              ? t("quiz.authPrompt.signupTitle")
              : t("quiz.authPrompt.loginTitle")}
          </DialogTitle>
          <DialogDescription>
            {mode === "signup"
              ? t("quiz.authPrompt.signupSubtitle")
              : t("quiz.authPrompt.loginSubtitle")}
          </DialogDescription>
        </DialogHeader>

        {mode === "signup" ? (
          <form className="grid gap-3" onSubmit={handleSignup}>
            <div className="grid gap-1.5">
              <Label htmlFor="quiz-signup-name">{t("auth.nameLabel")}</Label>
              <Input
                id="quiz-signup-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t("auth.namePlaceholder")}
                autoComplete="name"
                required
                minLength={2}
                maxLength={120}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="quiz-signup-phone">
                {t("auth.phoneLabel")}
                <span className="ms-1 text-xs font-normal text-muted-foreground">({t("common.optional")})</span>
              </Label>
              <PhoneNumberInput
                id="quiz-signup-phone"
                value={phone}
                onChange={setPhone}
                placeholder={t("auth.phonePlaceholder")}
                autoComplete="tel"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="quiz-signup-email">{t("auth.emailLabel")}</Label>
              <Input
                id="quiz-signup-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t("auth.emailPlaceholder")}
                autoComplete="email"
                required
                maxLength={254}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="quiz-signup-password">{t("auth.passwordLabel")}</Label>
              <Input
                id="quiz-signup-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t("auth.passwordPlaceholder")}
                autoComplete="new-password"
                required
                minLength={6}
                maxLength={128}
              />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <Button type="submit" disabled={isSubmitting} className="mt-1">
              {isSubmitting
                ? t("quiz.authPrompt.submitting")
                : t("auth.signupAction")}
            </Button>
            <button
              type="button"
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
              onClick={() => {
                setError(null);
                setMode("login");
              }}
              disabled={isSubmitting}
            >
              {t("quiz.authPrompt.switchToLogin")}
            </button>
          </form>
        ) : (
          <form className="grid gap-3" onSubmit={handleLogin}>
            <LoginModeTabs mode={loginMode} onChange={setLoginMode} />
            {loginMode === "phone" ? (
              <div className="grid gap-1.5">
                <Label htmlFor="quiz-login-phone">{t("auth.phoneLabel")}</Label>
                <PhoneNumberInput
                  id="quiz-login-phone"
                  value={phone}
                  onChange={setPhone}
                  placeholder={t("auth.phonePlaceholder")}
                  autoComplete="tel"
                  required
                />
              </div>
            ) : (
              <div className="grid gap-1.5">
                <Label htmlFor="quiz-login-email">{t("auth.emailLabel")}</Label>
                <Input
                  id="quiz-login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t("auth.emailPlaceholder")}
                  autoComplete="email"
                  required
                  maxLength={254}
                />
              </div>
            )}
            <div className="grid gap-1.5">
              <Label htmlFor="quiz-login-password">{t("auth.passwordLabel")}</Label>
              <Input
                id="quiz-login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t("auth.passwordPlaceholder")}
                autoComplete="current-password"
                required
                minLength={6}
                maxLength={128}
              />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <Button type="submit" disabled={isSubmitting} className="mt-1">
              {isSubmitting
                ? t("quiz.authPrompt.submitting")
                : t("auth.loginAction")}
            </Button>
            <button
              type="button"
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
              onClick={() => {
                setError(null);
                setMode("signup");
              }}
              disabled={isSubmitting}
            >
              {t("quiz.authPrompt.switchToSignup")}
            </button>
          </form>
        )}
      </DialogContent>
    </Dialog>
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
      className="grid grid-cols-2 gap-1 rounded-md border border-border/70 bg-muted/40 p-1"
    >
      <TabButton
        active={mode === "email"}
        onClick={() => onChange("email")}
        icon={<AtSign className="size-3.5" />}
      >
        {t("auth.emailLabel")}
      </TabButton>
      <TabButton
        active={mode === "phone"}
        onClick={() => onChange("phone")}
        icon={<PhoneCall className="size-3.5" />}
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
        "inline-flex items-center justify-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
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
