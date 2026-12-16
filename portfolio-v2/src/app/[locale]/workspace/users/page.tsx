import { getTranslations, setRequestLocale } from "next-intl/server";
import { getPayload } from "payload";
import config from "@payload-config";
import { Link, redirect } from "@/i18n/navigation";
import { getSessionUser } from "@/lib/auth";
import { toRole, toStatus, type Role, type Status } from "@/lib/auth-config";
import { CreateUserPanel, PendingActions, RoleSelect, RowMenu } from "./user-controls";

type Row = {
  id: string;
  email: string;
  name: string | null;
  role: Role;
  status: Status;
  note: string | null;
  createdAt: string;
  sessions: number;
};

const TABS = ["pending", "active", "suspended", "all"] as const;
type Tab = (typeof TABS)[number];

/** Bo dau de tim "nguyen" ra "Nguyễn". */
const fold = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();

export default async function UsersPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ tab?: string; q?: string }>;
}) {
  const { locale } = await params;
  const sp = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("users");

  const me = await getSessionUser();
  if (!me) return redirect({ href: "/login", locale });
  if (me.role !== "owner") return redirect({ href: "/workspace", locale });

  const payload = await getPayload({ config });
  const { docs } = await payload.find({
    collection: "users",
    limit: 1000,
    sort: "-createdAt",
    depth: 0,
    overrideAccess: true,
    showHiddenFields: true,
  });
  const now = Date.now();
  const rows: Row[] = docs.map((d) => {
    const u = d as unknown as Record<string, unknown>;
    const sessions = Array.isArray(u.sessions)
      ? (u.sessions as { expiresAt: string }[]).filter((s) => +new Date(s.expiresAt) > now).length
      : 0;
    return {
      id: String(d.id),
      email: String(u.email ?? ""),
      name: typeof u.name === "string" && u.name ? u.name : null,
      role: toRole(u.role),
      status: toStatus(u.status),
      note: typeof u.note === "string" && u.note ? u.note : null,
      createdAt: String(u.createdAt ?? ""),
      sessions,
    };
  });

  const counts = {
    all: rows.length,
    pending: rows.filter((r) => r.status === "pending").length,
    active: rows.filter((r) => r.status === "active").length,
    suspended: rows.filter((r) => r.status === "suspended").length,
  };
  const tab: Tab = TABS.includes(sp.tab as Tab) ? (sp.tab as Tab) : counts.pending ? "pending" : "active";
  const q = (sp.q ?? "").trim();
  const shown = rows
    .filter((r) => tab === "all" || r.status === tab)
    .filter((r) => !q || fold(`${r.name ?? ""} ${r.email}`).includes(fold(q)));

  const fmt = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "vi-VN", {
    dateStyle: "medium",
    timeZone: "Asia/Ho_Chi_Minh",
  });
  const since = (iso: string) => {
    const days = Math.floor((now - +new Date(iso)) / 864e5);
    if (days < 1) return t("today");
    return t("daysAgo", { n: days });
  };

  const STATUS_STYLE: Record<Status, string> = {
    pending: "bg-amber-400/15 text-amber-500",
    active: "bg-[color-mix(in_oklab,var(--accent)_15%,transparent)] text-[var(--accent)]",
    suspended: "bg-[#e8705a]/15 text-[#e8705a]",
  };

  return (
    <>
      <div className="flex flex-wrap items-end gap-4">
        <div className="grow">
          <h1 className="text-[32px] font-bold tracking-tight">{t("title")}</h1>
          <p className="mt-2 max-w-[620px] text-[15px] leading-relaxed text-[var(--mute)]">{t("lead")}</p>
        </div>
      </div>

      {/* Chi so */}
      <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {(
          [
            ["all", t("statTotal")],
            ["pending", t("status_pending")],
            ["active", t("status_active")],
            ["suspended", t("status_suspended")],
          ] as const
        ).map(([key, label]) => (
          <Link
            key={key}
            href={{ pathname: "/workspace/users", query: { tab: key } }}
            className={`spotlight rounded-2xl border bg-[var(--surface)] p-5 transition-colors ${
              tab === key ? "border-[var(--accent)]" : "border-[var(--border)] hover:border-[var(--mute)]"
            }`}
          >
            <p className="text-[13px] text-[var(--mute)]">{label}</p>
            <p className="mt-2 flex items-baseline gap-2 text-3xl font-bold tabular-nums">
              {counts[key]}
              {key === "pending" && counts.pending > 0 ? (
                <span className="relative flex size-2">
                  <span className="absolute inset-0 animate-ping rounded-full bg-amber-400 opacity-70" />
                  <span className="relative size-2 rounded-full bg-amber-400" />
                </span>
              ) : null}
            </p>
          </Link>
        ))}
      </div>

      {/* Tao tai khoan */}
      <details className="group mt-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)]" open={rows.length <= 1}>
        <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
          <span className="flex size-8 items-center justify-center rounded-lg bg-[var(--accent)] text-[var(--on-accent)]">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </span>
          <span className="grow">
            <span className="block font-medium">{t("createTitle")}</span>
            <span className="block text-[13px] text-[var(--mute)]">{t("createLead")}</span>
          </span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-[var(--mute)] transition-transform group-open:rotate-180" aria-hidden="true">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </summary>
        <div className="border-t border-[var(--border)] px-5 py-5">
          <CreateUserPanel />
        </div>
      </details>

      {/* Tab + tim kiem */}
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <nav className="flex flex-wrap gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1" aria-label={t("filter")}>
          {TABS.map((key) => (
            <Link
              key={key}
              href={{ pathname: "/workspace/users", query: { tab: key, ...(q ? { q } : {}) } }}
              aria-current={tab === key ? "page" : undefined}
              className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm transition-colors ${
                tab === key ? "bg-[var(--bg)] font-medium text-[var(--fg)] shadow-sm" : "text-[var(--mute)] hover:text-[var(--fg)]"
              }`}
            >
              {key === "all" ? t("tabAll") : t(`status_${key}`)}
              <span
                className={`rounded-full px-1.5 text-[11px] tabular-nums ${
                  key === "pending" && counts.pending ? "bg-amber-400 text-black" : "bg-[var(--border)]"
                }`}
              >
                {counts[key]}
              </span>
            </Link>
          ))}
        </nav>
        <span className="grow" />
        <form className="relative" role="search">
          <input type="hidden" name="tab" value={tab} />
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--mute)]" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <input
            name="q"
            defaultValue={q}
            placeholder={t("search")}
            aria-label={t("search")}
            className="w-64 rounded-xl border border-[var(--border)] bg-[var(--surface)] py-2.5 pr-3 pl-9 text-sm outline-none focus:border-[var(--accent)]"
          />
        </form>
      </div>

      {/* Danh sach */}
      {shown.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-[var(--border)] px-6 py-14 text-center">
          <p className="font-medium">{tab === "pending" && !q ? t("emptyPending") : t("empty")}</p>
          <p className="mt-1 text-sm text-[var(--mute)]">{tab === "pending" && !q ? t("emptyPendingLead") : t("emptyLead")}</p>
        </div>
      ) : tab === "pending" ? (
        <ul className="mt-6 grid gap-4 xl:grid-cols-2">
          {shown.map((r) => (
            <li key={r.id} className="rounded-2xl border border-amber-400/40 bg-[var(--surface)] p-5">
              <div className="flex items-start gap-3">
                <Avatar name={r.name ?? r.email} />
                <div className="min-w-0 grow">
                  <p className="truncate font-medium">{r.name ?? t("noName")}</p>
                  <p className="truncate text-sm text-[var(--mute)]">{r.email}</p>
                </div>
                <span className="shrink-0 text-xs text-[var(--mute)]" title={fmt.format(new Date(r.createdAt))}>
                  {since(r.createdAt)}
                </span>
              </div>
              <blockquote className="mt-4 rounded-xl bg-[var(--bg)] px-4 py-3 text-sm leading-relaxed text-[var(--mute)]">
                {r.note ? `“${r.note}”` : <span className="italic">{t("noNote")}</span>}
              </blockquote>
              <div className="mt-4">
                <PendingActions id={r.id} email={r.email} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] text-left text-xs uppercase tracking-[0.08em] text-[var(--mute)]">
                <th className="px-5 py-3 font-medium">{t("colAccount")}</th>
                <th className="px-3 py-3 font-medium">{t("role")}</th>
                <th className="px-3 py-3 font-medium">{t("colStatus")}</th>
                <th className="px-3 py-3 font-medium">{t("colSessions")}</th>
                <th className="px-3 py-3 font-medium">{t("colCreated")}</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {shown.map((r) => {
                const self = r.id === String(me.id);
                return (
                  <tr key={r.id} className="align-top transition-colors hover:bg-[color-mix(in_oklab,var(--bg)_50%,transparent)]">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar name={r.name ?? r.email} />
                        <div className="min-w-0">
                          <p className="flex items-center gap-2 font-medium">
                            <span className="truncate">{r.name ?? t("noName")}</span>
                            {self ? (
                              <span className="rounded-full border border-[var(--border)] px-1.5 text-[10px] font-medium uppercase tracking-wide text-[var(--mute)]">
                                {t("you")}
                              </span>
                            ) : null}
                          </p>
                          <p className="truncate text-[13px] text-[var(--mute)]">{r.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-4">
                      {r.status === "pending" ? (
                        <span className="text-[var(--mute)]">—</span>
                      ) : (
                        <RoleSelect id={r.id} role={r.role} disabled={self} />
                      )}
                    </td>
                    <td className="px-3 py-4">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_STYLE[r.status]}`}>
                        <span className="size-1.5 rounded-full bg-current" />
                        {t(`status_${r.status}`)}
                      </span>
                    </td>
                    <td className="px-3 py-4 tabular-nums text-[var(--mute)]">{r.sessions}</td>
                    <td className="px-3 py-4 text-[var(--mute)]" title={fmt.format(new Date(r.createdAt))}>
                      {since(r.createdAt)}
                    </td>
                    <td className="px-5 py-4">
                      {r.status === "pending" ? (
                        <PendingActions id={r.id} email={r.email} />
                      ) : (
                        <RowMenu id={r.id} email={r.email} status={r.status} self={self} />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function Avatar({ name }: { name: string }) {
  // Mau on dinh theo ten, trong dai teal -> xanh duong.
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const hue = 160 + (h % 70);
  return (
    <span
      className="flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white uppercase"
      style={{ background: `linear-gradient(135deg, hsl(${hue} 65% 42%), hsl(${hue + 30} 70% 32%))` }}
      aria-hidden
    >
      {name.trim().slice(0, 1)}
    </span>
  );
}
