"use client";

import { useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { HINT_COOKIE } from "@/lib/auth-config";

/**
 * Nut tai khoan tren header cong khai. Trang cong khai la HTML tinh, nen
 * trang thai dang nhap doc tu cookie goi y (proxy giu no khop voi JWT that).
 * Khong goi API, khong lam cham trang cho khach.
 *
 * - Chua dang nhap: nut chia khoa nho -> /login
 * - Da dang nhap: chip chu cai dau + ten -> /workspace
 */
function readHint() {
  const m = document.cookie.match(new RegExp(`(?:^|; )${HINT_COOKIE}=([^;]*)`));
  if (!m) return "";
  try {
    return decodeURIComponent(m[1]);
  } catch {
    return "";
  }
}

const subscribe = () => () => {};

export function AccountChip() {
  const t = useTranslations("nav");
  // null tren server -> giu cho trong cung kich thuoc, khong nhay layout.
  const name = useSyncExternalStore(subscribe, readHint, () => null);

  if (name === null) return <span className="size-11" aria-hidden />;

  if (!name) {
    return (
      <Link
        href="/login"
        aria-label={t("signIn")}
        title={t("signIn")}
        className="flex size-11 items-center justify-center rounded-full border border-[var(--border)] text-[var(--mute)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
      >
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="8" cy="15" r="4" />
          <path d="M10.85 12.15L19 4M18 5l2 2M15 8l2 2" />
        </svg>
      </Link>
    );
  }

  return (
    <Link
      href="/workspace"
      className="flex items-center gap-2 rounded-full border border-[var(--border)] py-1 pr-3.5 pl-1 text-sm transition-colors hover:border-[var(--accent)]"
    >
      <span className="flex size-8 items-center justify-center rounded-full bg-[var(--accent)] text-[13px] font-bold text-[var(--on-accent)] uppercase">
        {name.slice(0, 1)}
      </span>
      <span className="max-w-[120px] truncate">{name}</span>
    </Link>
  );
}
