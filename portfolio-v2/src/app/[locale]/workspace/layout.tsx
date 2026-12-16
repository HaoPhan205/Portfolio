import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link, redirect } from "@/i18n/navigation";
import { AccountMenu } from "@/components/account-menu";
import { getSessionUser } from "@/lib/auth";
import { getPayload } from "payload";
import config from "@payload-config";
import { PaletteMount } from "@/components/palette-mount";
import { ThemeToggle } from "@/components/theme-toggle";
import { CATEGORY_LABEL, MODULES, type ModuleCategory } from "@/modules/registry";

const ORDER: ModuleCategory[] = ["video", "project", "dev"];

export default async function WorkspaceLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("workspace");
  const lang = locale as "vi" | "en";

  // Lop 2 cua cong dang nhap: proxy da kiem chu ky JWT, o day Payload kiem
  // them session con song trong DB (chua bi dang xuat / thu hoi).
  const user = await getSessionUser();
  if (!user) return redirect({ href: "/login", locale });

  // Owner thay so tai khoan cho duyet ngay tren sidebar.
  let pending = 0;
  if (user.role === "owner") {
    const payload = await getPayload({ config });
    pending = (
      await payload.count({ collection: "users", where: { status: { equals: "pending" } }, overrideAccess: true })
    ).totalDocs;
  }

  const groups = ORDER.map((category) => ({
    category,
    label: CATEGORY_LABEL[category][lang],
    items: MODULES.filter((m) => m.category === category),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex flex-wrap items-center gap-4 border-b border-[var(--border)] px-6 py-4">
        <Link href="/workspace" className="text-[15px] font-bold tracking-tight">
          {t("title")}
        </Link>
        <span className="grow" />
        <PaletteMount />
        <Link
          href="/"
          className="text-[13px] text-[var(--mute)] transition-colors hover:text-[var(--fg)]"
        >
          {t("backToSite")}
        </Link>
        <ThemeToggle />
        <AccountMenu user={user} locale={locale} />
      </header>

      <div className="flex grow flex-wrap items-start">
        <nav className="min-w-0 basis-[232px] border-[var(--border)] px-6 py-7 md:border-r">
          <div className="flex flex-col gap-7">
            {groups.map((group) => (
              <div key={group.category}>
                <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--mute)]">
                  {group.label}
                </p>
                <ul className="flex flex-col gap-0.5">
                  {group.items.map((item) => (
                    <li key={item.id}>
                      <Link
                        href={`/workspace/${item.id}`}
                        className="block rounded-lg px-3 py-2 text-[15px] text-[var(--mute)] transition-colors hover:bg-[var(--surface)] hover:text-[var(--fg)]"
                      >
                        {item.name[lang]}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            {user.role === "owner" ? (
              <div>
                <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--mute)]">
                  {t("adminGroup")}
                </p>
                <Link
                  href="/workspace/users"
                  className="flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-[15px] text-[var(--mute)] transition-colors hover:bg-[var(--surface)] hover:text-[var(--fg)]"
                >
                  {t("manageUsers")}
                  {pending > 0 ? (
                    <span className="rounded-full bg-amber-400 px-1.5 text-[11px] font-bold text-black tabular-nums">
                      {pending}
                    </span>
                  ) : null}
                </Link>
              </div>
            ) : null}
          </div>
        </nav>

        <main className="min-w-0 grow-[999] basis-[560px] px-6 py-7 md:px-9">{children}</main>
      </div>
    </div>
  );
}
