import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { getSessionUser, listSessions } from "@/lib/auth";
import { logoutAction, revokeSessionAction } from "@/lib/auth-actions";
import { PasswordForm } from "./password-form";

/**
 * Thu muc tinh "account" thang segment dong [tool], nen trang nay khong
 * dung voi registry cong cu.
 */
export default async function AccountPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ revoked?: string }>;
}) {
  const { locale } = await params;
  const { revoked } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("workspace");

  const user = await getSessionUser();
  if (!user) return redirect({ href: "/login", locale });
  const sessions = await listSessions(user.id);

  const fmt = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "vi-VN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Ho_Chi_Minh",
  });

  return (
    <>
      <h1 className="text-[32px] font-bold tracking-tight">{t("account")}</h1>
      <p className="mt-3 max-w-[560px] text-[15px] leading-relaxed text-[var(--mute)]">
        {t("accountLead")}
      </p>

      {revoked ? (
        <p role="status" className="mt-6 max-w-[720px] rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm">
          {t("revoked")}
        </p>
      ) : null}

      <section className="mt-9 max-w-[720px] rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <h2 className="mb-5 text-[13px] font-medium uppercase tracking-[0.12em] text-[var(--mute)]">
          {t("profile")}
        </h2>
        <dl className="grid gap-5 sm:grid-cols-3">
          <div>
            <dt className="mb-1 text-[13px] text-[var(--mute)]">{t("name")}</dt>
            <dd className="font-medium">{user.name ?? <span className="text-[var(--mute)]">{t("noName")}</span>}</dd>
          </div>
          <div className="min-w-0">
            <dt className="mb-1 text-[13px] text-[var(--mute)]">{t("email")}</dt>
            <dd className="truncate font-medium">{user.email}</dd>
          </div>
          <div>
            <dt className="mb-1 text-[13px] text-[var(--mute)]">{t("role")}</dt>
            <dd className="font-medium">{user.role === "owner" ? t("roleOwner") : user.role === "editor" ? t("roleEditor") : t("roleMember")}</dd>
          </div>
        </dl>
        {user.role !== "member" ? (
          <a href={`/admin/collections/users/${user.id}`} className="mt-6 inline-block text-sm text-[var(--accent)]">
            {t("editInAdmin")} →
          </a>
        ) : null}
      </section>

      <section className="mt-6 max-w-[720px] rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <h2 className="mb-2 text-[13px] font-medium uppercase tracking-[0.12em] text-[var(--mute)]">
          {t("pwTitle")}
        </h2>
        <p className="mb-5 text-sm leading-relaxed text-[var(--mute)]">{t("pwLead")}</p>
        <PasswordForm />
      </section>

      <section className="mt-6 max-w-[720px] rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <h2 className="mb-2 text-[13px] font-medium uppercase tracking-[0.12em] text-[var(--mute)]">
          {t("sessions")} · {sessions.length}
        </h2>
        <p className="mb-5 text-sm leading-relaxed text-[var(--mute)]">{t("sessionsLead")}</p>

        <ul className="divide-y divide-[var(--border)]">
          {sessions.map((s) => {
            const current = s.id === user.sid;
            return (
              <li key={s.id} className="flex flex-wrap items-center gap-4 py-4">
                <div className="min-w-0 grow">
                  <p className="flex items-center gap-2 text-sm font-medium">
                    {current ? (
                      <>
                        <span className="size-2 rounded-full bg-[var(--accent)]" />
                        {t("thisDevice")}
                      </>
                    ) : (
                      <span className="font-mono text-xs text-[var(--mute)]">#{s.id.slice(0, 8)}</span>
                    )}
                  </p>
                  <p className="mt-1 text-[13px] text-[var(--mute)]">
                    {t("signedIn")}: {fmt.format(new Date(s.createdAt))} · {t("expires")}:{" "}
                    {fmt.format(new Date(s.expiresAt))}
                  </p>
                </div>
                <form action={revokeSessionAction}>
                  <input type="hidden" name="locale" value={locale} />
                  <input type="hidden" name="sid" value={s.id} />
                  <button
                    type="submit"
                    className="rounded-[10px] border border-[var(--border)] px-3.5 py-2 text-sm transition-colors hover:border-[#e8705a] hover:text-[#e8705a]"
                  >
                    {current ? t("logout") : t("revoke")}
                  </button>
                </form>
              </li>
            );
          })}
        </ul>

        {sessions.length > 1 ? (
          <form action={logoutAction} className="mt-4 border-t border-[var(--border)] pt-4">
            <input type="hidden" name="locale" value={locale} />
            <input type="hidden" name="all" value="1" />
            <button type="submit" className="text-sm text-[#e8705a]">
              {t("logoutAll")}
            </button>
          </form>
        ) : null}
      </section>

    </>
  );
}
