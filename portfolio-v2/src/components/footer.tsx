import { useTranslations } from "next-intl";

export function Footer() {
  const t = useTranslations();

  return (
    <footer className="relative overflow-hidden border-t border-[var(--border)] px-6 pt-20 pb-9 md:px-20">
      <p
        aria-hidden
        className="pointer-events-none select-none text-center text-[clamp(4rem,17vw,15rem)] font-bold leading-[0.8] tracking-[-0.06em] text-transparent [-webkit-text-stroke:1px_var(--border)]"
      >
        Eric Phan
      </p>
      <div className="mx-auto mt-14 flex max-w-[1280px] flex-wrap items-center gap-4">
        <p className="grow text-sm text-[var(--mute)]">
          © 2026 Phan Văn Hảo · {t("contact.address")}
        </p>
        <p className="text-sm text-[var(--mute)]">{t("footer.builtWith")}</p>
        <a
          href="#top"
          className="flex size-10 items-center justify-center rounded-full border border-[var(--border)] text-[var(--mute)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
          aria-label={t("footer.toTop")}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M12 19V5M6 11l6-6 6 6" />
          </svg>
        </a>
      </div>
    </footer>
  );
}
