import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Header } from "@/components/header";
import { Showreel } from "@/components/showreel";
import { FeaturedCard, ProjectCard } from "@/components/project-card";
import { projects } from "@/content/projects";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <Home />;
}

function Home() {
  const t = useTranslations();
  const featured = projects.find((p) => p.featured)!;
  const rest = projects.filter((p) => !p.featured);

  return (
    <>
      <Header />

      <main>
        <section className="mx-auto max-w-[1280px] px-6 pt-20 pb-24 md:px-20 md:pt-28">
          <p className="rise mb-7 text-[13px] font-medium uppercase tracking-[0.14em] text-[var(--accent)]">
            {t("hero.eyebrow")}
          </p>
          <h1 className="rise max-w-[880px] text-[clamp(2.5rem,6vw,4.25rem)] font-bold leading-[1.06] tracking-[-0.035em] [animation-delay:60ms]">
            {t("hero.titleLine1")}
            <br />
            {t("hero.titleLine2")}
          </h1>
          <p className="rise mt-8 max-w-[620px] text-[19px] leading-[1.65] text-[var(--mute)] [animation-delay:140ms]">
            {t("hero.lead")}
          </p>
          <div className="rise mt-11 flex flex-wrap gap-3.5 [animation-delay:220ms]">
            <a
              href="#reel"
              className="inline-flex items-center gap-2.5 rounded-[10px] bg-[var(--accent)] px-7 py-4 text-base font-medium text-[var(--on-accent)]"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M8 5l12 7-12 7z" />
              </svg>
              {t("hero.watchReel")}
            </a>
            <a
              href="#cv"
              className="inline-flex items-center rounded-[10px] border border-[var(--border)] px-7 py-4 text-base font-medium"
            >
              {t("hero.downloadCv")}
            </a>
          </div>
          <p className="mt-9 text-sm text-[var(--mute)]">{t("hero.availability")}</p>
        </section>

        <section id="reel" className="mx-auto max-w-[1280px] px-6 pb-24 md:px-20 md:pb-28">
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
            <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-5">
              {(["edit", "film", "photo", "content", "code"] as const).map((key) => (
                <div key={key} className="reveal">
                  <h3 className="mb-2 text-base font-medium">{t(`skills.${key}`)}</h3>
                  <p className="text-sm leading-relaxed text-[var(--mute)]">
                    {t(`skills.${key}Note`)}
                  </p>
                </div>
              ))}
            </div>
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
              className="min-w-0 grow basis-[340px] rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-9"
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

      <footer className="flex flex-wrap items-center gap-4 border-t border-[var(--border)] px-6 py-9 md:px-20">
        <p className="grow text-sm text-[var(--mute)]">© 2026 Phan Văn Hảo · {t("contact.address")}</p>
        <p className="text-sm text-[var(--mute)]">Next.js · AVIF · 0 KB animation</p>
      </footer>
    </>
  );
}
