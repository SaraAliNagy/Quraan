import {
  getDictionary,
  getTranslation,
  type SupportedLocale,
} from "@workspace/i18n";
import { OverviewSection } from "@/components/dashboard/overview-section";

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const paramsResolved = await params;
  const locale = paramsResolved.lang as SupportedLocale;
  const dictionary = getDictionary(locale);
  const t = (key: string) => getTranslation(dictionary, key);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">{t("analytics.overview.title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("dashboard.subtitle")}</p>
      </div>
      <OverviewSection />
    </div>
  );
}
