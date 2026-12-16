import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getPayload } from "payload";
import config from "@payload-config";
import { Link } from "@/i18n/navigation";
import { LocaleSwitch } from "@/components/locale-switch";
import { ThemeToggle } from "@/components/theme-toggle";
import { getSessionUser } from "@/lib/auth";
import { safeNext } from "@/lib/auth-config";
import { CATEGORY_LABEL, MODULES } from "@/modules/registry";
import { LoginForm, SetupForm } from "./login-form";

/**
 * Mot trang, ba trang thai:
 *   - DB chua san sang   -> huong dan khoi tao
 *   - Chua co tai khoan  -> tao tai khoan chu so huu ngay tai day, vao luon
 *   - Da co tai khoan    -> dang nhap
 */
export default async function LoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string; out?: string }>;
}) {
  const { locale } = await params;
  const { next, out } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("workspace");
  const lang = locale === "en" ? "en" : "vi";
  const target = safeNext(next, locale);

  // DB chua co bang (vd. payload.db rong roi chay `npm start`: Payload chi tu
  // tao bang khi `next dev`) -> bao ro thay vi trang loi 500.
  let totalDocs: number | null = null;
  try {
    const payload = await getPayload({ config });
    totalDocs = (await payload.count({ collection: "users", overrideAccess: true })).totalDocs;
  } catch (err) {
    console.error("[login] Khong doc duoc bang users. DB da duoc khoi tao chua?", err);
  }

  // Phien con song that (kiem ca DB) -> vao thang workspace.
  if (totalDocs && !out && (await getSessionUser())) redirect(target);

  const mode = totalDocs === null ? "db" : totalDocs === 0 ? "setup" : "login";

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

          {mode === "setup" ? (
            <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--border)] px-3 py-1 text-xs text-[var(--accent)]">
              <span className="size-1.5 rounded-full bg-[var(--accent)]" />
              {t("setupBadge")}
            </span>
          ) : null}

          <h1 className="text-[32px] font-bold leading-tight tracking-[-0.03em]">
            {mode === "setup" ? t("setupTitle") : mode === "db" ? t("dbErrorTitle") : t("loginTitle")}
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[var(--mute)]">
            {mode === "setup" ? t("setupLead") : mode === "db" ? t("dbErrorLead") : t("loginLead")}
          </p>

          {out ? (
            <p role="status" className="mt-6 flex items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm">
              <span className="size-2 rounded-full bg-[var(--accent)]" />
              {out === "all" ? t("loggedOutAll") : t("loggedOut")}
            </p>
          ) : null}

          <div className="mt-8">
            {mode === "setup" ? <SetupForm locale={locale} next={target} /> : null}
            {mode === "login" ? <LoginForm locale={locale} next={target} /> : null}
            {mode === "db" ? (
              <pre className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 font-mono text-sm">
                npm run dev
              </pre>
            ) : null}
          </div>

          <div className="mt-8 flex items-start gap-3 border-t border-[var(--border)] pt-6 text-[13px] leading-relaxed text-[var(--mute)]">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden="true">
              <rect x="4" y="10" width="16" height="11" rx="2" />
              <path d="M8 10V7a4 4 0 018 0v3" />
            </svg>
            <span>{mode === "setup" ? t("setupNote") : t("loginNote")}</span>
          </div>
        </div>
      </section>
    </main>
  );
}
