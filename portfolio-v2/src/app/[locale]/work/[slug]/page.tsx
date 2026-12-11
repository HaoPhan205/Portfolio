import { notFound } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { SiteFx } from "@/components/site-fx";
import { PictureSlot } from "@/components/picture-slot";
import { getProject, projects, type Locale, type Project } from "@/content/projects";
import { routing } from "@/i18n/routing";

export function generateStaticParams() {
  return routing.locales.flatMap((locale) =>
    projects.map((project) => ({ locale, slug: project.slug })),
  );
}

export default async function WorkPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const project = getProject(slug);
  if (!project) notFound();

  return <CaseStudy project={project} />;
}

function CaseStudy({ project }: { project: Project }) {
  const locale = useLocale() as Locale;
  const t = useTranslations("work");
  const next = projects.find((p) => p.slug !== project.slug)!;

  const facts = [
    { label: t("client"), value: project.client },
    { label: t("role"), value: project.role[locale] },
    { label: t("period"), value: project.period[locale] },
    { label: t("tools"), value: project.tools },
    { label: t("deliverable"), value: project.deliverable[locale] },
  ];

  return (
    <>
      <Header />
      <SiteFx />

      <main>
        <section className="mx-auto max-w-[1280px] px-6 pt-14 pb-12 md:px-20">
          <Link
            href="/work"
            className="mb-9 inline-flex items-center gap-2 text-sm text-[var(--accent)]"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M19 12H5M11 18l-6-6 6-6" />
            </svg>
            {t("backToWork")}
          </Link>
          <p className="mb-4 text-[13px] font-medium uppercase tracking-[0.14em] text-[var(--accent)]">
            {project.kind[locale]} · {project.year}
          </p>
          <h1 className="max-w-[880px] text-[clamp(2.25rem,5vw,3.875rem)] font-bold leading-[1.07] tracking-[-0.035em]">
            {project.title[locale]}
          </h1>
          <p className="mt-7 max-w-[660px] text-xl leading-[1.6] text-[var(--mute)]">
            {project.summary[locale]}
          </p>
        </section>

        <section className="mx-auto max-w-[1280px] px-6 pb-18 md:px-20">
          <div
            className="overflow-hidden rounded-2xl border border-[var(--border)]"
            style={{ viewTransitionName: `cover-${project.slug}` }}
          >
            <PictureSlot label={t("cover")} ratio="21 / 9" />
          </div>
        </section>

        <section className="mx-auto max-w-[1280px] px-6 pb-22 md:px-20">
          <div className="flex flex-wrap gap-20">
            <div className="flex min-w-0 grow-[999] basis-[540px] flex-col gap-13">
              {(["context", "problem", "whatIDid", "result"] as const).map((key) => (
                <div key={key} className="reveal">
                  <h2 className="mb-4 text-[15px] font-medium uppercase tracking-[0.12em] text-[var(--accent)]">
                    {t(key)}
                  </h2>
                  <p className="text-lg leading-[1.75]">
                    [Viết nội dung phần {t(key).toLowerCase()} ở đây.]
                  </p>
                </div>
              ))}
            </div>

            <aside className="min-w-0 grow basis-[320px] self-start rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8">
              <h2 className="mb-6 text-[13px] font-medium uppercase tracking-[0.12em] text-[var(--mute)]">
                {t("info")}
              </h2>
              <dl className="flex flex-col gap-5">
                {facts.map((fact) => (
                  <div key={fact.label}>
                    <dt className="mb-1 text-[13px] text-[var(--mute)]">{fact.label}</dt>
                    <dd className="text-base font-medium">{fact.value}</dd>
                  </div>
                ))}
              </dl>
            </aside>
          </div>
        </section>

        <section className="mx-auto max-w-[1280px] px-6 pb-22 md:px-20">
          <h2 className="mb-8 text-[28px] font-bold tracking-tight">{t("beforeAfter")}</h2>
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <div className="overflow-hidden rounded-xl border border-[var(--border)]">
                <PictureSlot label={t("before")} />
              </div>
              <p className="mt-3.5 text-[13px] uppercase tracking-[0.1em] text-[var(--mute)]">
                {t("before")}
              </p>
            </div>
            <div>
              <div className="overflow-hidden rounded-xl border border-[var(--border)]">
                <PictureSlot label={t("after")} />
              </div>
              <p className="mt-3.5 text-[13px] uppercase tracking-[0.1em] text-[var(--accent)]">
                {t("after")}
              </p>
            </div>
          </div>
        </section>

        <section className="border-t border-[var(--border)] bg-[var(--surface)] px-6 py-18 md:px-20">
          <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-8">
            <div className="min-w-0 grow-[999] basis-[420px]">
              <p className="mb-2.5 text-[13px] uppercase tracking-[0.12em] text-[var(--mute)]">
                {t("next")}
              </p>
              <h2 className="text-[36px] font-bold tracking-tight">{next.title[locale]}</h2>
              <p className="mt-3 text-base text-[var(--mute)]">{next.summary[locale]}</p>
            </div>
            <Link
              href={`/work/${next.slug}`}
              className="inline-flex items-center gap-2.5 rounded-[10px] bg-[var(--accent)] px-7 py-4 text-base font-medium text-[var(--on-accent)]"
            >
              {t("viewProject")}
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
