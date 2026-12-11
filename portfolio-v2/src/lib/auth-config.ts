/**
 * Hang so dang nhap dung chung cho proxy, server action va Payload config.
 * File nay KHONG import payload, de proxy chay nhe.
 */

const DEFAULT_SECRET = "doi-bien-nay-truoc-khi-deploy";

export const PAYLOAD_SECRET = process.env.PAYLOAD_SECRET || DEFAULT_SECRET;

if (process.env.NODE_ENV === "production" && PAYLOAD_SECRET === DEFAULT_SECRET) {
  // Secret mac dinh = ai doc duoc repo cung ky duoc JWT gia.
  console.warn(
    "[auth] PAYLOAD_SECRET dang la gia tri mac dinh. Dat mot chuoi ngau nhien dai truoc khi deploy.",
  );
}

/** Ten cookie JWT cua Payload: `${cookiePrefix}-token`, prefix mac dinh la "payload". */
export const AUTH_COOKIE = "payload-token";

/**
 * Cookie "goi y" KHONG httpOnly, chi chua ten hien thi. Header cong khai doc no
 * de biet nen hien chip tai khoan hay nut dang nhap, ma khong phai goi API
 * cho moi luot xem. Cookie nay khong co quyen gi: moi kiem tra that deu dung
 * payload-token.
 */
export const HINT_COOKIE = "ep_user";

/** Phien song 7 ngay. Payload tu het han JWT va xoa session trong DB. */
export const SESSION_SECONDS = 60 * 60 * 24 * 7;

export const ROLES = ["owner", "editor"] as const;
export type Role = (typeof ROLES)[number];

/** Chi cho phep chuyen huong ve duong dan noi bo, chan open redirect. */
export function safeNext(next: unknown, locale: string) {
  const fallback = `/${locale}/workspace`;
  if (typeof next !== "string") return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
