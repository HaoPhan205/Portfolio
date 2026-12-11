import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { Locale, Project } from "@/content/projects";
import { PictureSlot } from "./picture-slot";

export function FeaturedCard({ project }: { project: Project }) {
  const locale = useLocale() as Locale;
  const t = useTranslations("work");

  return (
    <Link
      href={`/work/${project.slug}`}
      className="scene reveal mt-12 block"
      style={{ viewTransitionName: `cover-${project.slug}` }}
    >
      <div className="tilt overflow-hidden rounded-2xl border border-[var(--border)]">
        <PictureSlot label={`${t("cover")} — ${project.client}`} ratio="21 / 9" />
      </div>
      <div className="mt-7 flex flex-wrap gap-8">
        <div className="min-w-0 grow-[999] basis-[420px]">
          <p className="mb-2.5 text-[13px] uppercase tracking-[0.1em] text-[var(--accent)]">
            {project.kind[locale]} · {project.year}
          </p>
          <h3 className="mb-3 text-[27px] font-bold tracking-tight">{project.title[locale]}</h3>
          <p className="max-w-[560px] text-base leading-relaxed text-[var(--mute)]">
            {project.summary[locale]}
          </p>
        </div>
        <div className="flex flex-wrap content-start gap-2 self-center">
          {project.tags[locale].map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-[var(--border)] px-3.5 py-1.5 text-[13px]"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </Link>
  );
}

export function ProjectCard({ project }: { project: Project }) {
  const locale = useLocale() as Locale;
  const t = useTranslations("work");

  return (
    <Link
      href={`/work/${project.slug}`}
      className="scene reveal block"
      style={{ viewTransitionName: `cover-${project.slug}` }}
    >
      <div className="tilt overflow-hidden rounded-2xl border border-[var(--border)]">
        <PictureSlot label={`${t("cover")} — ${project.client}`} ratio="4 / 3" inner />
      </div>
      <p className="mt-5.5 mb-2.5 text-[13px] uppercase tracking-[0.1em] text-[var(--accent)]">
        {project.kind[locale]} · {project.year}
      </p>
      <h3 className="mb-2.5 text-[22px] font-bold tracking-tight">{project.title[locale]}</h3>
      <p className="text-[15px] leading-relaxed text-[var(--mute)]">{project.summary[locale]}</p>
    </Link>
  );
}
