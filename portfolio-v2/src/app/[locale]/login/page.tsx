import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getPayload } from "payload";
import config from "@payload-config";
import { Link } from "@/i18n/navigation";
import { getSessionUser } from "@/lib/auth";
import { safeNext } from "@/lib/auth-config";
import { AuthShell } from "./auth-shell";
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
    <AuthShell locale={locale}>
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
        {mode === "login" ? (
          <>
            <LoginForm locale={locale} next={target} />
            <p className="mt-6 text-center text-sm text-[var(--mute)]">
              {t("noAccount")}{" "}
              <Link href="/register" className="font-medium text-[var(--accent)]">
                {t("registerLink")}
              </Link>
            </p>
          </>
        ) : null}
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
    </AuthShell>
  );
}
