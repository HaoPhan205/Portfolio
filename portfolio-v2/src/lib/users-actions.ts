"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { getPayload } from "payload";
import config from "@payload-config";
import { getSessionUser, type SessionUser } from "./auth";
import { toRole, toStatus, type Role } from "./auth-config";

/**
 * Quan ly tai khoan — CHI owner. Moi action tu kiem lai quyen, khong tin
 * vao viec trang da an nut.
 *
 * Rao chan:
 *   - khong tu khoa / tu xoa / tu ha quyen chinh minh
 *   - khong de he thong mat owner cuoi cung
 *   - khoa tai khoan = xoa luon moi phien -> nguoi do bi dang xuat ngay
 */

export type ActionResult = { ok: boolean; message: string };

async function requireOwner(): Promise<SessionUser> {
  const me = await getSessionUser();
  if (!me || me.role !== "owner") throw new Error("FORBIDDEN");
  return me;
}

async function payloadInstance() {
  return getPayload({ config });
}

async function countActiveOwners() {
  const payload = await payloadInstance();
  const { totalDocs } = await payload.count({
    collection: "users",
    where: { and: [{ role: { equals: "owner" } }, { status: { not_equals: "suspended" } }, { status: { not_equals: "pending" } }] },
    overrideAccess: true,
  });
  return totalDocs;
}

async function getTarget(id: string) {
  const payload = await payloadInstance();
  return payload.findByID({ collection: "users", id, overrideAccess: true }) as Promise<
    Record<string, unknown> & { id: string | number; email: string }
  >;
}

/** Xoa moi session cua mot tai khoan (giong logoutOperation cua Payload). */
async function clearSessions(id: string | number) {
  const payload = await payloadInstance();
  const doc = (await payload.db.findOne({
    collection: "users",
    where: { id: { equals: id } },
  })) as Record<string, unknown> | null;
  if (!doc) return;
  doc.sessions = [];
  doc.updatedAt = null;
  await payload.db.updateOne({ collection: "users", id, data: doc, returning: false });
}

function done(message: string): ActionResult {
  revalidatePath("/[locale]/workspace/users", "page");
  revalidatePath("/[locale]/workspace", "layout");
  return { ok: true, message };
}

function fail(message: string): ActionResult {
  return { ok: false, message };
}

function isSelf(me: SessionUser, id: string) {
  return String(me.id) === String(id);
}

/** Moi action quan ly dung chung mot cua vao tu form: action + id + tham so. */
export async function manageUserAction(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  let me: SessionUser;
  try {
    me = await requireOwner();
  } catch {
    return fail("forbidden");
  }

  const op = String(form.get("op") ?? "");
  const id = String(form.get("id") ?? "");
  if (!id) return fail("missing");

  const payload = await payloadInstance();
  let target: Awaited<ReturnType<typeof getTarget>>;
  try {
    target = await getTarget(id);
  } catch {
    return fail("notFound");
  }
  const targetRole = toRole(target.role);
  const targetStatus = toStatus(target.status);
  const update = (data: Record<string, unknown>) =>
    payload.update({ collection: "users", id, data, overrideAccess: true });

  try {
    switch (op) {
      case "approve": {
        const role: Role = form.get("role") === "editor" ? "editor" : "member";
        await update({ status: "active", role });
        return done("approved");
      }
      case "reject": {
        if (targetStatus !== "pending") return fail("notPending");
        await payload.delete({ collection: "users", id, overrideAccess: true });
        return done("rejected");
      }
      case "suspend": {
        if (isSelf(me, id)) return fail("self");
        if (targetRole === "owner" && (await countActiveOwners()) <= 1) return fail("lastOwner");
        await update({ status: "suspended" });
        await clearSessions(id);
        return done("suspended");
      }
      case "activate": {
        await update({ status: "active" });
        return done("activated");
      }
      case "role": {
        const role = toRole(form.get("role"));
        if (isSelf(me, id) && role !== "owner") return fail("self");
        if (targetRole === "owner" && role !== "owner" && (await countActiveOwners()) <= 1) {
          return fail("lastOwner");
        }
        await update({ role });
        return done("roleChanged");
      }
      case "signout": {
        await clearSessions(id);
        return done("signedOut");
      }
      case "delete": {
        if (isSelf(me, id)) return fail("self");
        if (targetRole === "owner" && (await countActiveOwners()) <= 1) return fail("lastOwner");
        await payload.delete({ collection: "users", id, overrideAccess: true });
        return done("deleted");
      }
      case "resetPassword": {
        const password = generatePassword();
        await update({ password });
        await clearSessions(id);
        // Tra mat khau moi ve DUY NHAT mot lan de owner gui cho nguoi dung.
        return { ok: true, message: `password:${password}` };
      }
      default:
        return fail("unknownOp");
    }
  } catch (err) {
    console.error("[users] manage failed", op, err);
    return fail("unknown");
  }
}

function generatePassword() {
  // 14 ky tu, bo cac ky tu de nham (0/O, 1/l/I).
  const alphabet = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(14);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

export type CreateState = {
  ok: boolean;
  error: "missing" | "email" | "short" | "taken" | "forbidden" | "unknown" | null;
  /** Mat khau vua tao — hien mot lan de copy gui cho nguoi dung. */
  password: string | null;
  email: string;
};

/** Owner tao tai khoan truc tiep: active ngay, khong can duyet. */
export async function createUserAction(_prev: CreateState, form: FormData): Promise<CreateState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  const role = toRole(form.get("role"));
  const manual = String(form.get("password") ?? "");
  const base = { ok: false, password: null, email };

  try {
    await requireOwner();
  } catch {
    return { ...base, error: "forbidden" };
  }
  if (!email) return { ...base, error: "missing" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ...base, error: "email" };
  if (manual && manual.length < 8) return { ...base, error: "short" };

  const password = manual || generatePassword();
  try {
    const payload = await payloadInstance();
    const { totalDocs } = await payload.count({
      collection: "users",
      where: { email: { equals: email } },
      overrideAccess: true,
    });
    if (totalDocs > 0) return { ...base, error: "taken" };
    await payload.create({
      collection: "users",
      data: { email, password, name: name || undefined, role, status: "active" },
      overrideAccess: true,
    });
  } catch (err) {
    console.error("[users] create failed", err);
    return { ...base, error: "unknown" };
  }
  revalidatePath("/[locale]/workspace/users", "page");
  return { ok: true, error: null, password, email };
}
