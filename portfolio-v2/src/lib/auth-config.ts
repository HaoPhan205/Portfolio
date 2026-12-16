/**
 * Hang so dang nhap dung chung cho proxy, server action va Payload config.
 * File nay KHONG import payload, de proxy chay nhe.
 */

const DEFAULT_SECRET = "doi-bien-nay-truoc-khi-deploy";

export const PAYLOAD_SECRET = process.env.PAYLOAD_SECRET || DEFAULT_SECRET;

// Secret mac dinh = ai doc duoc repo cung ky duoc JWT gia, tu cap quyen owner.
// Tren Vercel thi dung han (build fail) thay vi chi canh bao.
if (process.env.VERCEL && PAYLOAD_SECRET === DEFAULT_SECRET) {
  throw new Error(
    "[auth] Chua dat PAYLOAD_SECRET tren Vercel. Vao Project Settings > Environment Variables, them PAYLOAD_SECRET = ket qua cua `openssl rand -hex 32`.",
  );
}
if (process.env.NODE_ENV === "production" && PAYLOAD_SECRET === DEFAULT_SECRET) {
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

/**
 * owner  — toan quyen, duyet va quan ly tai khoan
 * editor — dung cong cu + sua noi dung trong /admin
 * member — chi dung cong cu workspace; nguoi tu dang ky nhan vai tro nay
 */
export const ROLES = ["owner", "editor", "member"] as const;
export type Role = (typeof ROLES)[number];

/** Chi "active" moi dang nhap duoc. null (tai khoan tao truoc khi co truong nay) = active. */
export const STATUSES = ["pending", "active", "suspended"] as const;
export type Status = (typeof STATUSES)[number];

export function toRole(v: unknown): Role {
  return v === "owner" || v === "editor" ? v : "member";
}

export function toStatus(v: unknown): Status {
  return v === "pending" || v === "suspended" ? v : "active";
}

/** Chi cho phep chuyen huong ve duong dan noi bo, chan open redirect. */
export function safeNext(next: unknown, locale: string) {
  const fallback = `/${locale}/workspace`;
  if (typeof next !== "string") return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
