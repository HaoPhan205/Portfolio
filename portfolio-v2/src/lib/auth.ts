import { cache } from "react";
import { headers } from "next/headers";
import { getPayload } from "payload";
import config from "@payload-config";
import { toRole, toStatus, type Role } from "./auth-config";

export type SessionUser = {
  id: string | number;
  email: string;
  name: string | null;
  role: Role;
  /** id cua session hien tai trong DB — dung de danh dau "thiet bi nay". */
  sid: string | null;
};

/**
 * Doc nguoi dung tu cookie payload-token. Day la kiem tra DAY DU: Payload
 * xac minh chu ky JWT, han dung, VA session con trong DB hay da bi thu hoi.
 * cache(): nhieu component goi trong cung mot request chi ton mot lan.
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const payload = await getPayload({ config });
  const { user } = await payload.auth({ headers: await headers() });
  if (!user || user.collection !== "users") return null;
  const u = user as unknown as Record<string, unknown>;
  // Bi khoa / chua duyet sau khi da dang nhap -> coi nhu het phien ngay.
  if (toStatus(u.status) !== "active") return null;
  return {
    id: user.id,
    email: String(u.email ?? ""),
    name: typeof u.name === "string" && u.name ? u.name : null,
    role: toRole(u.role),
    sid: typeof u._sid === "string" ? u._sid : null,
  };
});

export function displayName(user: Pick<SessionUser, "name" | "email">) {
  return user.name || user.email.split("@")[0];
}

export type SessionInfo = { id: string; createdAt: string; expiresAt: string };

/** Cac phien (thiet bi) dang hoat dong cua mot tai khoan, moi nhat truoc. */
export async function listSessions(userId: SessionUser["id"]): Promise<SessionInfo[]> {
  const payload = await getPayload({ config });
  const doc = (await payload.db.findOne({
    collection: "users",
    where: { id: { equals: userId } },
  })) as { sessions?: SessionInfo[] } | null;
  const now = Date.now();
  return (doc?.sessions ?? [])
    .filter((s) => new Date(s.expiresAt).getTime() > now)
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
}
