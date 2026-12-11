import { getTranslations, setRequestLocale } from "next-intl/server";
import { getPayload } from "payload";
import config from "@payload-config";
import { redirect } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { getSessionUser } from "@/lib/auth";
import { safeNext } from "@/lib/auth-config";
import { LoginForm } from "./login-form";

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

  // Phien con song that (kiem ca DB) -> vao thang workspace.
  if (!out && (await getSessionUser())) {
    redirect(safeNext(next, locale));
  }

  // Chua co tai khoan nao -> chi duong sang trang tao user dau tien cua Payload.
  const payload = await getPayload({ config });
  const { totalDocs } = await payload.count({ collection: "users", overrideAccess: true });

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-20">
      <div className="w-full max-w-[400px]">
        <Link href="/" className="text-[17px] font-bold tracking-tight">
          Eric Phan<span className="text-[var(--accent)]">.</span>
        </Link>

        <h1 className="mt-10 text-[30px] font-bold tracking-tight">{t("loginTitle")}</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-[var(--mute)]">{t("loginLead")}</p>

        {out ? (
          <p role="status" className="mt-6 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm">
            {out === "all" ? t("loggedOutAll") : t("loggedOut")}
          </p>
        ) : null}

        {totalDocs === 0 ? (
          <div className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <h2 className="text-lg font-bold">{t("noUsersTitle")}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--mute)]">{t("noUsersLead")}</p>
            <a
              href="/admin/create-first-user"
              className="mt-5 inline-block rounded-[10px] bg-[var(--accent)] px-5 py-3 text-sm font-medium text-[var(--on-accent)]"
            >
              {t("noUsersCta")}
            </a>
          </div>
        ) : (
          <LoginForm locale={locale} next={safeNext(next, locale)} />
        )}

        <p className="mt-8 text-[13px] leading-relaxed text-[var(--mute)]">{t("loginNote")}</p>
      </div>
    </main>
  );
}
