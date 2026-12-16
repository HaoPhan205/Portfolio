import type { Access, FieldAccess } from "payload";
import { toRole, toStatus } from "@/lib/auth-config";

/**
 * Quyen dung chung cho cac collection. Moi kiem tra deu doi hoi tai khoan
 * dang "active": tai khoan bi khoa ma con token cu cung khong lam gi duoc.
 */
// Payload chua sinh type cho user (khong co payload-types.ts) -> nhan object
// bat ky roi doc hai truong can thiet.
type MaybeUser = object | null | undefined;
const field = (u: MaybeUser, key: "role" | "status") =>
  u ? (u as Record<string, unknown>)[key] : undefined;

const active = (u: MaybeUser) => Boolean(u) && toStatus(field(u, "status")) === "active";
export const isOwner = (u: MaybeUser) => active(u) && toRole(field(u, "role")) === "owner";
export const isStaff = (u: MaybeUser) => active(u) && toRole(field(u, "role")) !== "member";

export const ownerOnly: Access = ({ req }) => isOwner(req.user);
export const staffOnly: Access = ({ req }) => isStaff(req.user);
export const ownerField: FieldAccess = ({ req }) => isOwner(req.user);
