import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { logoutAction } from "@/lib/auth-actions";
import { displayName, type SessionUser } from "@/lib/auth";

/**
 * Menu tai khoan trong workspace. <details> tu mo/dong -> 0 KB JS.
 * Dang xuat la form goi server action, chay ca khi JS chua tai xong.
 */
export async function AccountMenu({ user, locale }: { user: SessionUser; locale: string }) {
  const t = await getTranslations("workspace");
  const name = displayName(user);

  const item =
    "block w-full rounded-lg px-3 py-2 text-left text-sm text-[var(--fg)] transition-colors hover:bg-[var(--bg)]";

  return (
    <details className="group relative">
      <summary
        className="flex cursor-pointer list-none items-center gap-2.5 rounded-full border border-[var(--border)] py-1 pr-3 pl-1 text-sm transition-colors hover:border-[var(--accent)] [&::-webkit-details-marker]:hidden"
        aria-label={t("account")}
      >
        <span className="flex size-8 items-center justify-center rounded-full bg-[var(--accent)] text-[13px] font-bold text-[var(--on-accent)] uppercase">
          {name.slice(0, 1)}
        </span>
        <span className="hidden max-w-[140px] truncate sm:inline">{name}</span>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-[var(--mute)] transition-transform group-open:rotate-180" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </summary>

      <div className="absolute right-0 z-50 mt-2 w-64 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-[0_24px_60px_-20px_rgb(0_0_0/0.5)]">
        <div className="px-3 pt-2 pb-3">
          <p className="truncate text-sm font-medium">{name}</p>
          <p className="truncate text-xs text-[var(--mute)]">{user.email}</p>
          <span className="mt-2 inline-block rounded-full bg-[color-mix(in_oklab,var(--accent)_15%,transparent)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent)]">
            {user.role === "owner" ? t("roleOwner") : user.role === "editor" ? t("roleEditor") : t("roleMember")}
          </span>
        </div>
        <div className="border-t border-[var(--border)] pt-2">
          <Link href="/workspace/account" className={item}>
            {t("account")}
          </Link>
          {user.role === "owner" ? (
            <Link href="/workspace/users" className={item}>
              {t("manageUsers")}
            </Link>
          ) : null}
          {user.role !== "member" ? (
            <a href="/admin" className={item}>
              {t("admin")}
            </a>
          ) : null}
        </div>
        <div className="mt-2 border-t border-[var(--border)] pt-2">
          <form action={logoutAction}>
            <input type="hidden" name="locale" value={locale} />
            <button type="submit" className={item}>
              {t("logout")}
            </button>
          </form>
          <form action={logoutAction}>
            <input type="hidden" name="locale" value={locale} />
            <input type="hidden" name="all" value="1" />
            <button type="submit" className={`${item} text-[#e8705a]`}>
              {t("logoutAll")}
            </button>
          </form>
        </div>
      </div>
    </details>
  );
}
