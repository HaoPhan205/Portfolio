import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { MODULES, getModule } from "@/modules/registry";
import { routing } from "@/i18n/routing";

/**
 * MOT route duy nhat phuc vu moi cong cu, doc tu registry.
 * Them cong cu = them entry trong registry.ts, khong sua file nay.
 */
export function generateStaticParams() {
  return routing.locales.flatMap((locale) =>
    MODULES.map((m) => ({ locale, tool: m.id })),
  );
}

export default async function ToolPage({
  params,
}: {
  params: Promise<{ locale: string; tool: string }>;
}) {
  const { locale, tool } = await params;
  setRequestLocale(locale);

  const module = getModule(tool);
  if (!module) notFound();

  const t = await getTranslations("workspace");
  const lang = locale as "vi" | "en";
  const { Component } = module;

  return (
    <>
      <Link
        href="/workspace"
        className="mb-7 inline-flex items-center gap-2 text-sm text-[var(--accent)]"
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M19 12H5M11 18l-6-6 6-6" />
        </svg>
        {t("dashboard")}
      </Link>

      <h1 className="text-[30px] font-bold tracking-tight">{module.name[lang]}</h1>
      <p className="mt-2.5 max-w-[620px] text-[15px] leading-relaxed text-[var(--mute)]">
        {module.summary[lang]}
      </p>

      <div className="mt-8">
        <Component />
      </div>
    </>
  );
}
