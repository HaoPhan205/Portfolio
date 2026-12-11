import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { AccountChip } from "./account-chip";
import { LocaleSwitch } from "./locale-switch";
import { ThemeToggle } from "./theme-toggle";

export function Header() {
  const t = useTranslations("nav");

  return (
    <header
      id="top"
      className="relative z-40 flex md:sticky md:top-0 flex-wrap items-center gap-6 border-b border-[var(--border)] bg-[color-mix(in_oklab,var(--bg)_72%,transparent)] px-6 py-5 backdrop-blur-xl backdrop-saturate-150 md:px-20"
    >
      <Link href="/" className="text-[17px] font-bold tracking-tight">
        Eric Phan<span className="text-[var(--accent)]">.</span>
      </Link>
      <nav className="flex grow flex-wrap justify-center gap-7 text-[15px]">
        <Link href="/#work" className="text-[var(--mute)] transition-colors hover:text-[var(--fg)]">
          {t("work")}
        </Link>
        <Link href="/#about" className="text-[var(--mute)] transition-colors hover:text-[var(--fg)]">
          {t("about")}
        </Link>
        <Link href="/workspace" className="text-[var(--mute)] transition-colors hover:text-[var(--fg)]">
          {t("tools")}
        </Link>
        <Link href="/#contact" className="text-[var(--mute)] transition-colors hover:text-[var(--fg)]">
          {t("contact")}
        </Link>
      </nav>
      <div className="flex items-center gap-2.5">
        <LocaleSwitch />
        <ThemeToggle />
        <AccountChip />
      </div>
    </header>
  );
}
