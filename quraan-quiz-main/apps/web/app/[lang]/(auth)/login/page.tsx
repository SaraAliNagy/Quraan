/**
 * Login page rendering the demo login form.
 */
import { Suspense } from "react";
import {
  getDictionary,
  getTranslation,
  type SupportedLocale,
} from "@workspace/i18n";
import { AuthExperienceShell } from "@/components/auth/AuthExperienceShell";
import { LoginForm } from "@/components/login/LoginForm";

export default async function LoginPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const paramsResolved = await params;
  const locale = paramsResolved.lang as SupportedLocale;
  const dictionary = getDictionary(locale);
  const t = (key: string) => getTranslation(dictionary, key);
  const highlights = [
    {
      title: t("home.features.auth.title"),
      body: t("home.features.auth.body"),
    },
    {
      title: t("home.features.i18n.title"),
      body: t("home.features.i18n.body"),
    },
    {
      title: t("dashboard.questionBankCard.title"),
      body: t("dashboard.questionBankCard.body"),
    },
  ];

  return (
    <AuthExperienceShell
      badge={t("navigation.login")}
      title={t("auth.loginTitle")}
      subtitle={t("auth.loginSubtitle")}
      highlights={highlights}
    >
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </AuthExperienceShell>
  );
}
