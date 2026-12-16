import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { LocaleSwitch } from "@/components/locale-switch";
import { ThemeToggle } from "@/components/theme-toggle";
import { CATEGORY_LABEL, MODULES } from "@/modules/registry";

/** Khung hai cot dung chung cho /login va /register. */
export async function AuthShell({ locale, children }: { locale: string; children: React.ReactNode }) {
  const t = await getTranslations("workspace");
  const lang = locale === "en" ? "en" : "vi";

  return (
    <main className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      {/* Cot trai: gioi thieu workspace (an tren man hep) */}
      <aside className="relative isolate hidden overflow-hidden border-r border-[var(--border)] bg-[var(--surface)] p-12 lg:flex lg:flex-col xl:p-16">
        <div aria-hidden className="hero-glow absolute inset-0 -z-10 opacity-90" />
        <div aria-hidden className="dot-grid absolute inset-0 -z-10 opacity-50" />

        <Link href="/" className="text-[17px] font-bold tracking-tight">
          Eric Phan<span className="text-[var(--accent)]">.</span>
        </Link>

        <div className="my-auto max-w-[460px] py-12">
          <p className="mb-4 text-[12px] font-medium uppercase tracking-[0.16em] text-[var(--accent)]">
            Workspace
          </p>
          <h2 className="text-[clamp(2rem,3vw,2.6rem)] font-bold leading-[1.1] tracking-[-0.03em]">
            {t("sideTitle")}
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-[var(--mute)]">{t("sideLead")}</p>

          <ul className="mt-10 flex flex-col gap-2.5">
            {MODULES.map((m, i) => (
              <li
                key={m.id}
                className="rise flex items-center gap-4 rounded-2xl border border-[var(--border)] bg-[color-mix(in_oklab,var(--bg)_70%,transparent)] px-4 py-3.5 backdrop-blur"
                style={{ animationDelay: `${120 + i * 70}ms` }}
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_oklab,var(--accent)_15%,transparent)] font-mono text-xs text-[var(--accent)]">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="min-w-0">
                  <span className="flex items-baseline gap-2">
                    <span className="font-medium">{m.name[lang]}</span>
                    <span className="text-[11px] uppercase tracking-[0.1em] text-[var(--mute)]">
                      {CATEGORY_LABEL[m.category][lang]}
                    </span>
                  </span>
                  <span className="mt-0.5 block truncate text-[13px] text-[var(--mute)]">
                    {m.summary[lang]}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-[13px] text-[var(--mute)]">{t("sideFoot")}</p>
      </aside>

      {/* Cot phai: form */}
      <section className="flex flex-col px-6 py-6 sm:px-10">
        <div className="flex items-center gap-3">
          <Link href="/" className="inline-flex items-center gap-2 text-sm text-[var(--mute)] transition-colors hover:text-[var(--fg)]">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M19 12H5M11 18l-6-6 6-6" />
            </svg>
            {t("backToSite")}
          </Link>
          <span className="grow" />
          <LocaleSwitch />
          <ThemeToggle />
        </div>

        <div className="mx-auto my-auto w-full max-w-[440px] py-14">
          <Link href="/" className="mb-10 inline-block text-[17px] font-bold tracking-tight lg:hidden">
            Eric Phan<span className="text-[var(--accent)]">.</span>
          </Link>
          {children}
        </div>
      </section>
    </main>
  );
}
