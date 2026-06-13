import Image from "next/image";
import {
  BookOpenText,
  Languages,
  ShieldCheck,
} from "lucide-react";
import heroImage from "@/app/holy-book-stand-mosque_843762-42.avif";

type AuthHighlight = {
  title: string;
  body: string;
};

type AuthExperienceShellProps = {
  badge: string;
  title: string;
  subtitle: string;
  highlights: AuthHighlight[];
  children: React.ReactNode;
};

const highlightIcons = [ShieldCheck, Languages, BookOpenText] as const;

export function AuthExperienceShell({
  badge,
  title,
  subtitle,
  highlights,
  children,
}: AuthExperienceShellProps) {
  return (
    <section className="relative flex min-h-full flex-1 items-start py-6 sm:py-8 lg:items-center lg:py-10">
      <div className="absolute inset-0 -z-20 bg-[radial-gradient(circle_at_top_left,rgba(17,94,89,0.18),transparent_32%),radial-gradient(circle_at_bottom_right,rgba(14,165,233,0.18),transparent_28%)]" />
      <div className="absolute inset-x-0 top-0 -z-10 h-64 bg-gradient-to-b from-primary/10 via-transparent to-transparent" />

      <div className="mx-auto grid w-full max-w-6xl gap-6 px-6 lg:grid-cols-[minmax(0,1.12fr)_minmax(23rem,28rem)] lg:items-stretch">
        <div className="order-2 overflow-hidden rounded-[2rem] border border-white/10 bg-slate-950 text-white shadow-[0_32px_120px_-52px_rgba(15,23,42,0.95)] lg:order-1">
          <div className="relative h-full min-h-[300px]">
            <Image
              src={heroImage}
              alt={title}
              fill
              priority
              sizes="(min-width: 1024px) 55vw, 100vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-br from-slate-950/95 via-slate-950/60 to-emerald-950/70" />
            <div className="absolute -left-12 top-8 h-40 w-40 rounded-full bg-primary/30 blur-3xl" />
            <div className="absolute bottom-0 right-0 h-48 w-48 rounded-full bg-cyan-400/20 blur-3xl" />

            <div className="relative flex h-full flex-col justify-between gap-10 p-6 sm:p-8 lg:p-10">
              <div className="max-w-xl space-y-4">
                <span className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-4 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-white/80">
                  {badge}
                </span>
                <div className="space-y-3">
                  <h1 className="max-w-lg text-3xl font-semibold leading-tight sm:text-4xl lg:text-5xl">
                    {title}
                  </h1>
                  <p className="max-w-xl text-sm leading-7 text-white/70 sm:text-base">
                    {subtitle}
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {highlights.map((item, index) => {
                  const Icon = highlightIcons[index] ?? ShieldCheck;

                  return (
                    <div
                      key={item.title}
                      className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm"
                    >
                      <Icon className="mb-3 size-5 text-emerald-200" />
                      <h2 className="text-sm font-semibold text-white">
                        {item.title}
                      </h2>
                      <p className="mt-2 text-sm leading-6 text-white/70">
                        {item.body}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="order-1 flex items-center justify-center lg:order-2">
          <div className="relative w-full">
            <div className="absolute inset-x-6 top-8 -z-10 h-36 rounded-full bg-primary/15 blur-3xl" />
            <div className="absolute bottom-2 right-0 -z-10 h-32 w-32 rounded-full bg-cyan-400/15 blur-3xl" />
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}
