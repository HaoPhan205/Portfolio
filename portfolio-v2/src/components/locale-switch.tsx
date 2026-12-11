"use client";

import { useParams } from "next/navigation";
import { usePathname, Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

export function LocaleSwitch() {
  const pathname = usePathname();
  const params = useParams();
  const active = (params?.locale as string) ?? routing.defaultLocale;

  return (
    <div className="flex overflow-hidden rounded-full border border-[var(--border)] text-[13px] font-medium">
      {routing.locales.map((locale) => {
        const isActive = locale === active;
        return (
          <Link
            key={locale}
            href={pathname}
            locale={locale}
            aria-current={isActive ? "true" : undefined}
            className={
              isActive
                ? "bg-[var(--accent)] px-3.5 py-1.5 text-[var(--on-accent)]"
                : "px-3.5 py-1.5 text-[var(--mute)] transition-colors hover:text-[var(--fg)]"
            }
          >
            {locale.toUpperCase()}
          </Link>
        );
      })}
    </div>
  );
}
