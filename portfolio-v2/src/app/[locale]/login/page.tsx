import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function LoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { locale } = await params;
  const { next, error } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("workspace");

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-20">
      <div className="w-full max-w-[400px]">
        <Link href="/" className="text-[17px] font-bold tracking-tight">
          Eric Phan<span className="text-[var(--accent)]">.</span>
        </Link>

        <h1 className="mt-10 text-[30px] font-bold tracking-tight">{t("loginTitle")}</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-[var(--mute)]">{t("loginLead")}</p>

        <form action="/api/auth" method="post" className="mt-8 flex flex-col gap-4">
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="next" value={next ?? `/${locale}/workspace`} />
          <label className="block">
            <span className="mb-2 block text-[13px] font-medium text-[var(--mute)]">
              {t("password")}
            </span>
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
              autoFocus
              className="w-full rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 text-base outline-none transition-colors focus:border-[var(--accent)]"
            />
          </label>

          {error ? (
            <p role="alert" className="text-sm text-[#e8705a]">
              {t("loginError")}
            </p>
          ) : null}

          <button
            type="submit"
            className="mt-1 rounded-[10px] bg-[var(--accent)] px-5 py-3.5 text-base font-medium text-[var(--on-accent)]"
          >
            {t("loginSubmit")}
          </button>
        </form>

        <p className="mt-8 text-[13px] leading-relaxed text-[var(--mute)]">{t("loginNote")}</p>
      </div>
    </main>
  );
}
