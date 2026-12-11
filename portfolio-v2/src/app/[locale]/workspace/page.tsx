import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { CATEGORY_LABEL, MODULES } from "@/modules/registry";

export default async function WorkspaceHome({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("workspace");
  const lang = locale as "vi" | "en";

  return (
    <>
      <h1 className="text-[32px] font-bold tracking-tight">{t("dashboard")}</h1>
      <p className="mt-3 max-w-[560px] text-[15px] leading-relaxed text-[var(--mute)]">
        {t("dashboardLead")}
      </p>

      <div className="mt-9 grid gap-4 sm:grid-cols-2">
        {MODULES.map((m) => (
          <Link
            key={m.id}
            href={`/workspace/${m.id}`}
            className="scene block rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 transition-colors hover:border-[var(--accent)]"
          >
            <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--accent)]">
              {CATEGORY_LABEL[m.category][lang]}
            </p>
            <h2 className="mb-2 text-[19px] font-bold tracking-tight">{m.name[lang]}</h2>
            <p className="text-sm leading-relaxed text-[var(--mute)]">{m.summary[lang]}</p>
          </Link>
        ))}
      </div>

      <p className="mt-10 rounded-2xl border border-[var(--border)] p-5 text-sm leading-relaxed text-[var(--mute)]">
        {t("registryNote")}
      </p>
    </>
  );
}
