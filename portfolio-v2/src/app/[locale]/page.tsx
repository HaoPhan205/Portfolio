import fs from "node:fs";
import path from "node:path";
import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Header } from "@/components/header";
import { Showreel } from "@/components/showreel";
import { FeaturedCard, ProjectCard } from "@/components/project-card";
import { projects } from "@/content/projects";
import { Footer } from "@/components/footer";
import { SiteFx } from "@/components/site-fx";
import { HeroCanvas } from "@/components/three/hero-canvas";
import { Magnetic, SplitTitle, StaggerGrid, StaggerItem } from "@/components/motion-bits";

/** Nut "Tai CV" chi hien khi da co public/cv.pdf — khong de link chet. */
const HAS_CV = fs.existsSync(path.join(process.cwd(), "public", "cv.pdf"));

const TOOLBELT = [
  "Premiere Pro",
  "After Effects",
  "DaVinci Resolve",
  "Lightroom",
  "React",
  "Next.js",
  "TypeScript",
  "Tailwind CSS",
  "Three.js",
  "WebGL",
];

const SKILL_ICONS: Record<string, React.ReactNode> = {
  edit: <path d="M4 7h16M4 12h10M4 17h13M18 14l3 3-3 3" />,
  film: (
    <>
      <rect x="3" y="6" width="13" height="12" rx="2" />
      <path d="M16 10l5-3v10l-5-3" />
    </>
  ),
  photo: (
    <>
      <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  content: <path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5" />,
  code: <path d="M9 7l-5 5 5 5M15 7l5 5-5 5M13 5l-2 14" />,
};

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <Home hasCv={HAS_CV} />;
}

function Home({ hasCv }: { hasCv: boolean }) {
  const t = useTranslations();
  const featured = projects.find((p) => p.featured)!;
  const rest = projects.filter((p) => !p.featured);

  return (
    <>
      <Header />

      <SiteFx />

      <main>
        <section className="relative isolate overflow-hidden">
          <div aria-hidden className="hero-glow absolute inset-0 -z-20" />
          <div aria-hidden className="dot-grid absolute inset-0 -z-20 opacity-60" />
          <HeroCanvas />

          <div className="mx-auto flex min-h-[calc(100svh-84px)] max-w-[1280px] flex-col justify-center px-6 pt-16 pb-24 md:px-20">
            <p className="rise mb-7 inline-flex w-fit items-center gap-2.5 rounded-full border border-[var(--border)] bg-[color-mix(in_oklab,var(--surface)_70%,transparent)] px-4 py-1.5 text-[12px] font-medium uppercase tracking-[0.14em] text-[var(--accent)] backdrop-blur">
              <span className="relative flex size-2">
                <span className="absolute inset-0 animate-ping rounded-full bg-[var(--accent)] opacity-60 motion-reduce:hidden" />
                <span className="relative size-2 rounded-full bg-[var(--accent)]" />
              </span>
              {t("hero.eyebrow")}
            </p>
            <SplitTitle
              lines={[t("hero.titleLine1"), t("hero.titleLine2")]}
              className="max-w-[920px] text-[clamp(2.4rem,5.2vw,4.25rem)] font-bold leading-[1.06] tracking-[-0.04em]"
            />
            <p className="rise mt-8 max-w-[560px] text-[19px] leading-[1.65] text-[var(--mute)] [animation-delay:450ms]">
              {t("hero.lead")}
            </p>
            <div className="rise mt-11 flex flex-wrap gap-3.5 [animation-delay:600ms]">
              <Magnetic>
                <a
                  href="#reel"
                  className="inline-flex items-center gap-2.5 rounded-[10px] bg-[var(--accent)] px-7 py-4 text-base font-medium text-[var(--on-accent)] shadow-[0_10px_40px_-12px_var(--accent)] transition-shadow hover:shadow-[0_14px_50px_-8px_var(--accent)]"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M8 5l12 7-12 7z" />
                  </svg>
                  {t("hero.watchReel")}
                </a>
              </Magnetic>
              <Magnetic>
                <a
                  href={hasCv ? "/cv.pdf" : "#contact"}
                  {...(hasCv ? { download: true } : {})}
                  className="inline-flex items-center rounded-[10px] border border-[var(--border)] bg-[color-mix(in_oklab,var(--bg)_60%,transparent)] px-7 py-4 text-base font-medium backdrop-blur transition-colors hover:border-[var(--accent)]"
                >
                  {hasCv ? t("hero.downloadCv") : t("hero.contactCta")}
                </a>
              </Magnetic>
            </div>
            <p className="rise mt-9 text-sm text-[var(--mute)] [animation-delay:700ms]">
              {t("hero.availability")}
            </p>

            <a
              href="#reel"
              className="absolute bottom-8 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-[var(--mute)] md:flex"
            >
              {t("hero.scroll")}
              <span className="relative h-10 w-px overflow-hidden bg-[var(--border)]">
                <span className="scroll-cue absolute inset-x-0 top-0 h-1/2 bg-[var(--accent)]" />
              </span>
            </a>
          </div>
        </section>

        <div className="marquee-mask overflow-hidden border-y border-[var(--border)] py-5" aria-label={t("skills.toolbelt")}>
          <div className="marquee gap-12 pr-12">
            {[...TOOLBELT, ...TOOLBELT].map((tool, i) => (
              <span
                key={i}
                aria-hidden={i >= TOOLBELT.length}
                className="flex items-center gap-12 text-lg font-medium whitespace-nowrap text-[var(--mute)]"
              >
                {tool}
                <span className="text-[var(--accent)]">✦</span>
              </span>
            ))}
          </div>
        </div>

        <section id="reel" className="mx-auto max-w-[1280px] px-6 pt-24 pb-24 md:px-20 md:pt-28 md:pb-28">
          <Showreel />
        </section>

        <section id="work" className="mx-auto max-w-[1280px] px-6 pb-24 md:px-20 md:pb-28">
          <div className="flex flex-wrap items-baseline gap-4 border-b border-[var(--border)] pb-8">
            <h2 className="grow text-[34px] font-bold tracking-tight">{t("work.heading")}</h2>
            <Link href="/work" className="text-[15px] text-[var(--accent)]">
              {t("work.all")} →
            </Link>
          </div>

          <FeaturedCard project={featured} />

          <div className="mt-18 grid gap-10 md:grid-cols-2">
            {rest.map((project) => (
              <ProjectCard key={project.slug} project={project} />
            ))}
          </div>
        </section>

        <section
          id="skills"
          className="border-y border-[var(--border)] bg-[var(--surface)] px-6 py-22 md:px-20"
        >
          <div className="mx-auto max-w-[1280px]">
            <h2 className="mb-3 text-[28px] font-bold tracking-tight">{t("skills.heading")}</h2>
            <p className="mb-12 max-w-[560px] text-base text-[var(--mute)]">{t("skills.lead")}</p>
            <StaggerGrid className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {(["edit", "film", "photo", "content", "code"] as const).map((key, i) => (
                <StaggerItem key={key}>
                  <div className="spotlight h-full rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-6">
                    <div className="mb-10 flex items-center justify-between">
                      <span className="flex size-11 items-center justify-center rounded-xl bg-[color-mix(in_oklab,var(--accent)_14%,transparent)] text-[var(--accent)]">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          {SKILL_ICONS[key]}
                        </svg>
                      </span>
                      <span className="font-mono text-xs text-[var(--mute)]">0{i + 1}</span>
                    </div>
                    <h3 className="mb-2 text-base font-medium">{t(`skills.${key}`)}</h3>
                    <p className="text-sm leading-relaxed text-[var(--mute)]">
                      {t(`skills.${key}Note`)}
                    </p>
                  </div>
                </StaggerItem>
              ))}
            </StaggerGrid>
          </div>
        </section>

        <section id="about" className="mx-auto max-w-[1280px] px-6 py-26 md:px-20">
          <div className="flex flex-wrap gap-18">
            <div className="min-w-0 grow-[999] basis-[480px]">
              <h2 className="mb-6 text-[34px] font-bold tracking-tight">{t("about.heading")}</h2>
              <p className="mb-5 text-[17px] leading-[1.7]">{t("about.p1")}</p>
              <p className="text-[17px] leading-[1.7] text-[var(--mute)]">{t("about.p2")}</p>
            </div>
            <div
              id="contact"
              className="spotlight min-w-0 grow basis-[340px] rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-9"
            >
              <h2 className="mb-2.5 text-[22px] font-bold tracking-tight">
                {t("contact.heading")}
              </h2>
              <p className="mb-7 text-[15px] leading-relaxed text-[var(--mute)]">
                {t("contact.lead")}
              </p>
              <a
                href={`mailto:${t("contact.email")}`}
                className="block rounded-[10px] bg-[var(--accent)] px-5 py-4 text-center text-base font-medium text-[var(--on-accent)]"
              >
                {t("contact.email")}
              </a>
              <a
                href={`tel:${t("contact.phone").replace(/\s/g, "")}`}
                className="mt-3 block text-center text-[15px] text-[var(--mute)] transition-colors hover:text-[var(--fg)]"
              >
                {t("contact.phone")}
              </a>
              <div className="mt-6 flex gap-6 text-sm">
                <a
                  href="https://github.com/HaoPhan205"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--accent)]"
                >
                  {t("contact.github")}
                </a>
                <a
                  href="https://web.facebook.com/EricPhannn"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--accent)]"
                >
                  {t("contact.facebook")}
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
