/**
 * Signup page mirroring the login visual shell with a registration form.
 */
import {
  getDictionary,
  getTranslation,
  type SupportedLocale,
} from "@workspace/i18n";
import { AuthExperienceShell } from "@/components/auth/AuthExperienceShell";
import { SignupForm } from "@/components/signup/SignupForm";

export default async function SignupPage({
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
      badge={t("navigation.signup")}
      title={t("auth.signupTitle")}
      subtitle={t("auth.signupSubtitle")}
      highlights={highlights}
    >
      <SignupForm />
    </AuthExperienceShell>
  );
}
