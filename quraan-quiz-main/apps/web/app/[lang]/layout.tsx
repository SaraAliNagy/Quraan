/**
 * Root layout for locale-based routes.
 * Responsible for global styling, fonts, and providers.
 */
import "@workspace/ui/styles/globals.css";
import { Inter, IBM_Plex_Sans_Arabic } from "next/font/google";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Providers } from "@/components/providers";
import {
  getDictionary,
  getTranslation,
  type SupportedLocale,
} from "@workspace/i18n";
import {
  getLocaleDirection,
  isSupportedLocale,
  SUPPORTED_LOCALES,
} from "@/lib/language-utils";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const ibmPlexArabic = IBM_Plex_Sans_Arabic({
  variable: "--font-ibm-plex",
  subsets: ["arabic"],
  weight: ["400", "600", "700"],
  display: "swap",
});

export function generateStaticParams() {
  return SUPPORTED_LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const paramsResolved = await params;
  const locale = isSupportedLocale(paramsResolved.lang)
    ? (paramsResolved.lang as SupportedLocale)
    : "en";
  const dictionary = getDictionary(locale);
  return {
    title: getTranslation(dictionary, "meta.title"),
    description: getTranslation(dictionary, "home.subtitle"),
  };
}

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const paramsResolved = await params;
  if (!isSupportedLocale(paramsResolved.lang)) {
    notFound();
  }

  const locale = paramsResolved.lang as SupportedLocale;
  const dir = getLocaleDirection(locale);
  const fontClass = dir === "rtl" ? "font-ibm-plex" : "font-inter";

  return (
    <html lang={locale} dir={dir} suppressHydrationWarning>
      <body
        className={`${inter.variable} ${ibmPlexArabic.variable} ${fontClass} bg-background text-foreground min-h-svh overflow-x-hidden`}
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
