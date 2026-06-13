import Image from "next/image";
import Link from "next/link";
import {
  BookOpen,
  BookMarked,
  Scale,
  Landmark,
  ShieldCheck,
  Brain,
  Sparkles,
  Clock,
  Users,
  ChevronRight,
  Star,
} from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { getDictionary, getTranslation, type SupportedLocale } from "@workspace/i18n";
import { HomeKeyframes } from "@/components/home/home-keyframes";
import { AnimatedSection } from "@/components/home/animated-section";
import { UnauthenticatedOnly } from "@/components/auth/unauthenticated-only";
import heroImage from "@/app/hero-image.png";
import smallImage from "@/app/small-image.png";
import authenticityImage from "@/app/holy-book-stand-mosque_843762-42.avif";

export default async function HomePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale = lang as SupportedLocale;
  const dictionary = getDictionary(locale);
  const t = (key: string) => getTranslation(dictionary, key);

  return (
    <>
      <HomeKeyframes />

      {/* ── Hero ── */}
      <section className="relative flex min-h-[92svh] items-center overflow-hidden">
        {/* Full-bleed hero image */}
        <Image
          src={heroImage}
          alt="Ornate Islamic archway"
          fill
          priority
          sizes="100vw"
          className="absolute inset-0 object-cover"
        />
        {/* Background: gradient + dot pattern (overlay so text stays readable) */}
        <div className="absolute inset-0 bg-gradient-to-br from-background/75 via-background/40 to-primary/10" />
        <div
          className="absolute inset-0 opacity-60"
          style={{
            backgroundImage:
              "radial-gradient(circle at 2px 2px, hsl(var(--primary) / 0.06) 1px, transparent 0)",
            backgroundSize: "40px 40px",
          }}
        />

        <div className="relative z-10 mx-auto flex w-full max-w-6xl items-center px-6 py-24">
          <div className="max-w-2xl">
            <span className="hero-in hero-in-1 inline-block rounded-full bg-primary/10 px-4 py-1.5 text-sm font-semibold uppercase tracking-widest text-primary mb-6">
              Islamic Knowledge Platform
            </span>

            <h1 className="hero-in hero-in-2 mb-6 text-5xl font-bold leading-[1.1] md:text-7xl">
              Master the{" "}
              <span className="italic text-primary">Quran</span>{" "}
              Through Interactive Learning
            </h1>

            <p className="hero-in hero-in-3 mb-10 max-w-lg text-lg leading-relaxed text-muted-foreground">
              A curated journey through Quranic knowledge — verified questions,
              adaptive learning, and a serene interface designed for deep focus.
            </p>

            <div className="hero-in hero-in-4 flex flex-wrap gap-4">
              <Button asChild size="lg" className="px-8 shadow-lg">
                <Link href={`/${locale}/take-quiz`}>{t("navigation.takeQuiz")}</Link>
              </Button>
              <UnauthenticatedOnly>
                <Button asChild size="lg" variant="outline" className="px-8">
                  <Link href={`/${locale}/login`}>{t("navigation.login")}</Link>
                </Button>
              </UnauthenticatedOnly>
            </div>
          </div>

        </div>
      </section>

      {/* ── Featured Highlight ── */}
      <section className="bg-muted/30 py-24">
        <div className="mx-auto max-w-6xl px-6">
          <AnimatedSection>
            <div className="relative overflow-hidden rounded-3xl border bg-card p-8 shadow-sm md:p-12 flex flex-col md:flex-row items-center gap-10">
              {/* Decorative blob */}
              <div className="pointer-events-none absolute -end-32 -top-32 h-64 w-64 rounded-full bg-primary/5" />

              <div className="flex-1 space-y-5">
                <div className="flex items-center gap-2">
                  <Star className="size-4 fill-primary text-primary" />
                  <span className="text-sm font-semibold uppercase tracking-widest text-primary">
                    Question Bank
                  </span>
                </div>
                <h2 className="text-3xl font-bold leading-tight md:text-4xl">
                  {t("dashboard.questionBankCard.title")}
                </h2>
                <p className="text-lg leading-relaxed text-muted-foreground">
                  {t("dashboard.questionBankCard.body")}
                </p>
                <div className="flex items-center gap-6 text-sm font-semibold text-muted-foreground">
                  <span className="flex items-center gap-2">
                    <Clock className="size-4" /> Self-paced
                  </span>
                  <span className="flex items-center gap-2">
                    <Users className="size-4" /> Multi-level
                  </span>
                </div>
                <UnauthenticatedOnly>
                  <Button asChild size="lg" className="shadow-md">
                    <Link href={`/${locale}/login`}>{t("home.primaryCta")}</Link>
                  </Button>
                </UnauthenticatedOnly>
              </div>

              {/* Stats panel */}
              <div className="relative flex h-64 w-full shrink-0 flex-col items-center justify-center gap-6 overflow-hidden rounded-2xl border border-primary/20 shadow-lg md:w-72">
                <Image
                  src={smallImage}
                  alt="Open Quran on a wooden table"
                  fill
                  sizes="(min-width: 768px) 18rem, 100vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-br from-primary/55 via-primary/40 to-primary/60" />
                <div className="relative z-10 text-center">
                  <div className="text-5xl font-bold text-primary-foreground">114</div>
                  <div className="mt-1 text-sm font-medium text-primary-foreground/80">
                    Surahs Covered
                  </div>
                </div>
                <div className="relative z-10 h-8 w-px bg-primary-foreground/30" />
                <div className="relative z-10 grid grid-cols-2 gap-8 text-center">
                  <div>
                    <div className="text-2xl font-bold text-primary-foreground">30</div>
                    <div className="text-xs text-primary-foreground/80">Juz</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-primary-foreground">60</div>
                    <div className="text-xs text-primary-foreground/80">Hizb</div>
                  </div>
                </div>
              </div>
            </div>
          </AnimatedSection>
        </div>
      </section>

      {/* ── Categories Bento Grid ── */}
      <section
        className="py-32"
        style={{
          backgroundImage:
            "radial-gradient(circle at 2px 2px, hsl(var(--primary) / 0.05) 1px, transparent 0)",
          backgroundSize: "40px 40px",
        }}
      >
        <div className="mx-auto max-w-6xl px-6">
          <AnimatedSection className="mb-16 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-xl">
              <h2 className="mb-4 text-4xl font-bold md:text-5xl">Explore Knowledge</h2>
              <p className="text-lg leading-relaxed text-muted-foreground">
                Systematically structured paths to deepen your understanding of
                faith, history, and practice.
              </p>
            </div>
            <Link
              href={`/${locale}/dashboard`}
              className="flex shrink-0 items-center gap-1 font-semibold text-primary transition-all hover:gap-2"
            >
              View All <ChevronRight className="size-4" />
            </Link>
          </AnimatedSection>

          {/* Grid */}
          <div className="grid grid-cols-1 gap-5 md:h-[600px] md:grid-cols-4 md:grid-rows-2">
            {/* Large card — spans 2 cols × 2 rows */}
            <AnimatedSection className="h-full md:col-span-2 md:row-span-2">
              <div className="group relative flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-transparent bg-muted/50 p-8 shadow-sm transition-all duration-500 hover:border-primary/20 hover:bg-primary hover:shadow-xl">
                <div className="pointer-events-none absolute end-0 top-0 p-6 opacity-[0.06] transition-opacity group-hover:opacity-10">
                  <BookOpen className="size-44" />
                </div>
                <div className="z-10">
                  <div className="mb-8 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary shadow-md transition-colors group-hover:bg-white">
                    <BookOpen className="size-6 text-white transition-colors group-hover:text-primary" />
                  </div>
                  <h3 className="mb-3 text-2xl font-bold transition-colors group-hover:text-white">
                    Holy Quran
                  </h3>
                  <p className="leading-relaxed text-muted-foreground transition-colors group-hover:text-white/80">
                    Tafsir, recitation rules, and thematic studies of the Divine
                    Revelation.
                  </p>
                </div>
                <Button
                  asChild
                  className="mt-6 w-fit transition-colors group-hover:bg-white group-hover:text-primary"
                >
                  <Link href={`/${locale}/login`}>Explore</Link>
                </Button>
              </div>
            </AnimatedSection>

            {/* Wide card */}
            <AnimatedSection delay={100} className="h-full md:col-span-2">
              <div className="group flex h-full items-center justify-between rounded-3xl border bg-card p-7 transition-all hover:border-primary/30 hover:shadow-lg">
                <div className="flex items-center gap-5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10">
                    <BookMarked className="size-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="mb-0.5 font-bold text-lg">Seerah of the Prophet</h3>
                    <p className="text-sm text-muted-foreground">
                      The life and legacy of Muhammad (PBUH).
                    </p>
                  </div>
                </div>
                <ChevronRight className="size-5 shrink-0 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
              </div>
            </AnimatedSection>

            {/* Small card 1 */}
            <AnimatedSection delay={180} className="h-full">
              <div className="group flex h-full flex-col justify-between rounded-3xl border bg-card p-7 transition-all hover:border-primary/30 hover:shadow-lg">
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
                  <Scale className="size-5 text-primary" />
                </div>
                <div>
                  <h3 className="mb-1.5 font-bold">Fiqh & Hadith</h3>
                  <p className="text-sm text-muted-foreground">
                    Understanding jurisprudence and prophetic traditions.
                  </p>
                </div>
                <Link
                  href={`/${locale}/login`}
                  className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary transition-all hover:gap-2"
                >
                  Browse <ChevronRight className="size-3" />
                </Link>
              </div>
            </AnimatedSection>

            {/* Small card 2 */}
            <AnimatedSection delay={250} className="h-full">
              <div className="group flex h-full flex-col justify-between rounded-3xl border bg-card p-7 transition-all hover:border-primary/30 hover:shadow-lg">
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
                  <Landmark className="size-5 text-primary" />
                </div>
                <div>
                  <h3 className="mb-1.5 font-bold">Islamic History</h3>
                  <p className="text-sm text-muted-foreground">
                    The rise and golden ages of Islamic civilization.
                  </p>
                </div>
                <Link
                  href={`/${locale}/login`}
                  className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary transition-all hover:gap-2"
                >
                  Browse <ChevronRight className="size-3" />
                </Link>
              </div>
            </AnimatedSection>
          </div>
        </div>
      </section>

      {/* ── Why Choose Us ── */}
      <section className="relative overflow-hidden bg-background py-32">
        {/* Full-bleed authenticity image */}
        <Image
          src={authenticityImage}
          alt="Holy book on a wooden stand inside a mosque"
          fill
          sizes="100vw"
          className="absolute inset-0 object-cover"
        />
        {/* Readability overlay — strong on the content side, fades to image */}
        <div className="absolute inset-0 bg-gradient-to-r from-background/85 via-background/40 to-transparent" />

        <div className="relative z-10 mx-auto max-w-6xl px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2">
            {/* Features side */}
            <div className="space-y-10">
              <AnimatedSection>
                <h2 className="text-4xl font-bold leading-tight md:text-5xl">
                  Authenticity in every{" "}
                  <span className="italic text-primary">scholarly</span> thought
                </h2>
              </AnimatedSection>

              <div className="space-y-8">
                {[
                  {
                    icon: ShieldCheck,
                    title: t("home.features.auth.title"),
                    body: t("home.features.auth.body"),
                    delay: 80,
                  },
                  {
                    icon: Brain,
                    title: t("home.features.i18n.title"),
                    body: t("home.features.i18n.body"),
                    delay: 180,
                  },
                  {
                    icon: Sparkles,
                    title: t("home.features.api.title"),
                    body: t("home.features.api.body"),
                    delay: 280,
                  },
                ].map((f) => (
                  <AnimatedSection key={f.title} delay={f.delay} className="flex gap-5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                      <f.icon className="size-5 text-primary" />
                    </div>
                    <div>
                      <h4 className="mb-1 text-lg font-bold">{f.title}</h4>
                      <p className="leading-relaxed text-muted-foreground">{f.body}</p>
                    </div>
                  </AnimatedSection>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA Banner ── */}
      <section className="px-6 py-24">
        <AnimatedSection className="relative mx-auto max-w-5xl overflow-hidden rounded-[2.5rem] bg-primary p-12 text-center shadow-2xl md:p-20">
          {/* Decorative lines */}
          <div className="pointer-events-none absolute inset-0 opacity-[0.06]">
            <svg className="h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 100">
              <path d="M0 0 L100 100 M100 0 L0 100" stroke="white" strokeWidth="0.3" />
              <path d="M50 0 L50 100 M0 50 L100 50" stroke="white" strokeWidth="0.3" />
            </svg>
          </div>

          <div className="relative z-10">
            <h2 className="mb-6 text-3xl font-bold text-primary-foreground md:text-5xl">
              Ready to deepen your connection?
            </h2>
            <p className="mx-auto mb-10 max-w-2xl text-lg leading-relaxed text-primary-foreground/80">
              Join seekers tracking their progress, earning achievements, and
              building a consistent learning habit.
            </p>
            <div className="flex flex-col justify-center gap-4 sm:flex-row">
              <UnauthenticatedOnly>
                <Button
                  asChild
                  size="lg"
                  className="bg-white px-10 font-bold text-primary shadow-xl hover:bg-white/90"
                >
                  <Link href={`/${locale}/login`}>{t("home.primaryCta")}</Link>
                </Button>
              </UnauthenticatedOnly>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/30 px-10 font-bold text-white hover:bg-white/10"
              >
                <Link href={`/${locale}/dashboard`}>{t("home.secondaryCta")}</Link>
              </Button>
            </div>
          </div>
        </AnimatedSection>
      </section>
    </>
  );
}
