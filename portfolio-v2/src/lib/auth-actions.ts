"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getPayload } from "payload";
import { login, logout } from "@payloadcms/next/auth";
import config from "@payload-config";
import { HINT_COOKIE, SESSION_SECONDS, safeNext } from "./auth-config";
import { displayName, getSessionUser } from "./auth";

export type LoginState = {
  error: "invalid" | "locked" | "missing" | "pending" | "suspended" | "unknown" | null;
  email: string;
};

async function setHint(name: string) {
  (await cookies()).set(HINT_COOKIE, name, {
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
}

async function clearHint() {
  (await cookies()).delete(HINT_COOKIE);
}

/**
 * Dang nhap bang tai khoan Payload. login() cua @payloadcms/next/auth tu:
 * kiem mat khau, dem so lan sai / khoa tai khoan, tao session trong DB va
 * dat cookie payload-token (httpOnly).
 */
export async function loginAction(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const locale = form.get("locale") === "en" ? "en" : "vi";
  const next = safeNext(form.get("next"), locale);

  if (!email || !password) return { error: "missing", email };

  try {
    const result = await login({ collection: "users", config, email, password });
    const user = result.user as unknown as { name?: string; email: string };
    await setHint(displayName({ name: user.name ?? null, email: user.email }));
  } catch (err) {
    const name = (err as { name?: string })?.name;
    // Khong phan biet "sai email" voi "sai mat khau" -> khong lo email nao co tai khoan.
    if (name === "AuthenticationError") return { error: "invalid", email };
    if (name === "LockedAuth") return { error: "locked", email };
    if (name === "AccountPending") return { error: "pending", email };
    if (name === "AccountSuspended") return { error: "suspended", email };
    console.error("[auth] login failed", err);
    return { error: "unknown", email };
  }

  // redirect() nem ra mot exception dac biet -> phai nam ngoai try.
  redirect(next);
}

export type SetupState = {
  error: "missing" | "email" | "short" | "mismatch" | "exists" | "unknown" | null;
  name: string;
  email: string;
};

/**
 * Lan dau chay: tao tai khoan chu so huu ngay tren trang dang nhap, roi
 * dang nhap luon. Chi hoat dong khi DB chua co tai khoan nao — sau do moi
 * tai khoan moi phai do owner tao trong /admin.
 *
 * Giong /admin/create-first-user cua Payload: tren site da deploy, ai mo
 * trang nay truoc khi ban tao tai khoan se thanh owner. Tao tai khoan ngay
 * sau khi deploy.
 */
export async function setupOwnerAction(_prev: SetupState, form: FormData): Promise<SetupState> {
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const confirm = String(form.get("confirm") ?? "");
  const locale = form.get("locale") === "en" ? "en" : "vi";
  const next = safeNext(form.get("next"), locale);
  const keep = { name, email };

  if (!email || !password) return { error: "missing", ...keep };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "email", ...keep };
  if (password.length < 8) return { error: "short", ...keep };
  if (password !== confirm) return { error: "mismatch", ...keep };

  try {
    const payload = await getPayload({ config });
    const { totalDocs } = await payload.count({ collection: "users", overrideAccess: true });
    if (totalDocs > 0) return { error: "exists", ...keep };

    await payload.create({
      collection: "users",
      data: { email, password, name: name || undefined, role: "owner", status: "active" },
      overrideAccess: true,
    });
    await login({ collection: "users", config, email, password });
    await setHint(displayName({ name: name || null, email }));
  } catch (err) {
    console.error("[auth] setup owner failed", err);
    return { error: "unknown", ...keep };
  }

  redirect(next);
}

export type RegisterState = {
  error: "missing" | "email" | "short" | "mismatch" | "taken" | "unknown" | null;
  done: boolean;
  name: string;
  email: string;
  note: string;
};

/**
 * Dang ky cong khai: tao tai khoan member o trang thai "pending". Khong dang
 * nhap ngay — owner phai duyet trong Workspace > Quan ly tai khoan.
 * Vai tro va trang thai bi co dinh o day, client khong gui len duoc.
 */
export async function registerAction(_prev: RegisterState, form: FormData): Promise<RegisterState> {
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const note = String(form.get("note") ?? "").trim().slice(0, 500);
  const password = String(form.get("password") ?? "");
  const confirm = String(form.get("confirm") ?? "");
  const keep = { done: false, name, email, note };

  // Bay bot: o "website" an voi nguoi that. Bot dien vao -> gia vo thanh cong.
  if (String(form.get("website") ?? "")) return { ...keep, error: null, done: true };

  if (!name || !email || !password) return { ...keep, error: "missing" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ...keep, error: "email" };
  if (password.length < 8) return { ...keep, error: "short" };
  if (password !== confirm) return { ...keep, error: "mismatch" };

  try {
    const payload = await getPayload({ config });
    const { totalDocs } = await payload.count({
      collection: "users",
      where: { email: { equals: email } },
      overrideAccess: true,
    });
    if (totalDocs > 0) return { ...keep, error: "taken" };
    await payload.create({
      collection: "users",
      data: { email, password, name, note: note || undefined, role: "member", status: "pending" },
      overrideAccess: true,
    });
  } catch (err) {
    console.error("[auth] register failed", err);
    return { ...keep, error: "unknown" };
  }
  return { ...keep, error: null, done: true };
}

/** Dang xuat thiet bi nay, hoac moi thiet bi neu all = true. */
export async function logoutAction(form: FormData) {
  const locale = form.get("locale") === "en" ? "en" : "vi";
  const all = form.get("all") === "1";
  await logout({ config, allSessions: all });
  await clearHint();
  redirect(`/${locale}/login?out=${all ? "all" : "1"}`);
}

/** Thu hoi mot phien cu the (vd. may tinh quen dang xuat o quan cafe). */
export async function revokeSessionAction(form: FormData) {
  const locale = form.get("locale") === "en" ? "en" : "vi";
  const sid = String(form.get("sid") ?? "");
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/login`);

  if (sid === user.sid) {
    await logout({ config });
    await clearHint();
    redirect(`/${locale}/login?out=1`);
  }

  // Cung cach logoutOperation cua Payload xoa session: sua thang mang
  // sessions, giu nguyen updatedAt.
  const payload = await getPayload({ config });
  const doc = (await payload.db.findOne({
    collection: "users",
    where: { id: { equals: user.id } },
  })) as (Record<string, unknown> & { sessions?: { id: string }[] }) | null;
  if (doc) {
    doc.sessions = (doc.sessions ?? []).filter((s) => s.id !== sid);
    doc.updatedAt = null;
    await payload.db.updateOne({
      collection: "users",
      id: user.id,
      data: doc,
      returning: false,
    });
  }
  redirect(`/${locale}/workspace/account?revoked=1`);
}

export type PasswordState = {
  ok: boolean;
  error: "missing" | "short" | "mismatch" | "same" | "wrong" | "locked" | "forbidden" | "unknown" | null;
};

/**
 * Doi mat khau cho chinh minh (moi vai tro, ke ca member khong vao /admin).
 * Kiem mat khau hien tai bang payload.login -> sai cung bi dem va khoa nhu
 * dang nhap thuong. Doi xong: giu phien hien tai, thu hoi moi phien khac.
 */
export async function changePasswordAction(_prev: PasswordState, form: FormData): Promise<PasswordState> {
  const me = await getSessionUser();
  if (!me) return { ok: false, error: "forbidden" };
  const current = String(form.get("current") ?? "");
  const next = String(form.get("next") ?? "");
  const confirm = String(form.get("confirm") ?? "");
  if (!current || !next) return { ok: false, error: "missing" };
  if (next.length < 8) return { ok: false, error: "short" };
  if (next !== confirm) return { ok: false, error: "mismatch" };
  if (next === current) return { ok: false, error: "same" };

  const payload = await getPayload({ config });
  try {
    await payload.login({ collection: "users", data: { email: me.email, password: current } });
  } catch (err) {
    const name = (err as { name?: string })?.name;
    if (name === "AuthenticationError") return { ok: false, error: "wrong" };
    if (name === "LockedAuth") return { ok: false, error: "locked" };
    console.error("[auth] verify password failed", err);
    return { ok: false, error: "unknown" };
  }

  try {
    await payload.update({ collection: "users", id: me.id, data: { password: next }, overrideAccess: true });
    const doc = (await payload.db.findOne({
      collection: "users",
      where: { id: { equals: me.id } },
    })) as (Record<string, unknown> & { sessions?: { id: string }[] }) | null;
    if (doc) {
      doc.sessions = (doc.sessions ?? []).filter((s) => s.id === me.sid);
      doc.updatedAt = null;
      await payload.db.updateOne({ collection: "users", id: me.id, data: doc, returning: false });
    }
  } catch (err) {
    console.error("[auth] change password failed", err);
    return { ok: false, error: "unknown" };
  }
  return { ok: true, error: null };
}
