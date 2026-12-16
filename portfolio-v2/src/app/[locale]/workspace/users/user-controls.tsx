"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  createUserAction,
  manageUserAction,
  type ActionResult,
  type CreateState,
} from "@/lib/users-actions";
import type { Role, Status } from "@/lib/auth-config";

const BTN =
  "inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-1.5 text-[13px] font-medium transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50";
const BTN_PRIMARY =
  "inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-[13px] font-medium text-[var(--on-accent)] transition-opacity hover:opacity-90 disabled:opacity-50";
const BTN_DANGER =
  "inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-1.5 text-[13px] font-medium text-[#e8705a] transition-colors hover:border-[#e8705a] disabled:opacity-50";
const MENU_ITEM =
  "block w-full rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-[var(--bg)] disabled:opacity-50";

/** Ket qua cua action: thong bao ngan, mat khau moi thi hien de copy. */
function Feedback({ state }: { state: ActionResult | null }) {
  const t = useTranslations("users");
  if (!state) return null;
  if (state.ok && state.message.startsWith("password:")) {
    return <NewPassword password={state.message.slice("password:".length)} />;
  }
  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={`mt-2 text-xs ${state.ok ? "text-[var(--accent)]" : "text-[#e8705a]"}`}
    >
      {t(`msg.${state.message}` as "msg.unknown")}
    </p>
  );
}

function NewPassword({ password }: { password: string }) {
  const t = useTranslations("users");
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-3 rounded-xl border border-[var(--accent)]/40 bg-[color-mix(in_oklab,var(--accent)_8%,transparent)] p-3">
      <p className="text-xs text-[var(--mute)]">{t("newPasswordNote")}</p>
      <div className="mt-2 flex items-center gap-2">
        <code className="grow rounded-lg bg-[var(--bg)] px-3 py-2 font-mono text-sm tracking-wide select-all">
          {password}
        </code>
        <button
          type="button"
          className={BTN}
          onClick={async () => {
            await navigator.clipboard.writeText(password).catch(() => {});
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
        >
          {copied ? t("copied") : t("copy")}
        </button>
      </div>
    </div>
  );
}

/** Nut gui kem op; nut nguy hiem hoi xac nhan truoc. */
function OpButton({
  op,
  className,
  confirm,
  children,
  pending,
}: {
  op: string;
  className: string;
  confirm?: string;
  children: React.ReactNode;
  pending: boolean;
}) {
  return (
    <button
      type="submit"
      name="op"
      value={op}
      disabled={pending}
      className={className}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}

/** The tai khoan dang cho duyet: duyet thanh vien / bien tap, hoac tu choi. */
export function PendingActions({ id, email }: { id: string; email: string }) {
  const t = useTranslations("users");
  const [state, action, pending] = useActionState(manageUserAction, null);
  return (
    <div>
      <form action={action} className="flex flex-wrap gap-2">
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="op" value="approve" />
        <button type="submit" name="role" value="member" disabled={pending} className={BTN_PRIMARY}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
            <path d="M5 12l5 5 9-11" />
          </svg>
          {t("approveMember")}
        </button>
        <button type="submit" name="role" value="editor" disabled={pending} className={BTN}>
          {t("approveEditor")}
        </button>
      </form>
      <form action={action} className="mt-2">
        <input type="hidden" name="id" value={id} />
        <OpButton op="reject" className={BTN_DANGER} pending={pending} confirm={t("confirmReject", { email })}>
          {t("reject")}
        </OpButton>
      </form>
      <Feedback state={state} />
    </div>
  );
}

/** Doi vai tro: chon la gui luon. */
export function RoleSelect({ id, role, disabled }: { id: string; role: Role; disabled?: boolean }) {
  const t = useTranslations("users");
  const [state, action, pending] = useActionState(manageUserAction, null);
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} action={action}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="op" value="role" />
      <select
        name="role"
        defaultValue={role}
        disabled={disabled || pending}
        aria-label={t("role")}
        onChange={() => form.current?.requestSubmit()}
        className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-[13px] outline-none focus:border-[var(--accent)] disabled:opacity-60"
      >
        <option value="owner">{t("role_owner")}</option>
        <option value="editor">{t("role_editor")}</option>
        <option value="member">{t("role_member")}</option>
      </select>
      <Feedback state={state} />
    </form>
  );
}

/** Menu "..." cua moi dong: khoa / mo khoa, dang xuat moi phien, dat lai mat khau, xoa. */
export function RowMenu({ id, email, status, self }: { id: string; email: string; status: Status; self: boolean }) {
  const t = useTranslations("users");
  const [state, action, pending] = useActionState(manageUserAction, null);
  const details = useRef<HTMLDetailsElement>(null);

  // Thao tac xong thi dong menu.
  useEffect(() => {
    if (state && details.current) details.current.open = false;
  }, [state]);

  return (
    <div className="flex flex-col items-end">
      <details ref={details} className="relative">
        <summary
          aria-label={t("actions")}
          className="flex size-8 cursor-pointer list-none items-center justify-center rounded-lg border border-[var(--border)] text-[var(--mute)] transition-colors hover:text-[var(--fg)] [&::-webkit-details-marker]:hidden"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <circle cx="5" cy="12" r="1.8" />
            <circle cx="12" cy="12" r="1.8" />
            <circle cx="19" cy="12" r="1.8" />
          </svg>
        </summary>
        <form
          action={action}
          className="absolute right-0 z-30 mt-2 w-60 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-[0_24px_60px_-20px_rgb(0_0_0/0.5)]"
        >
          <input type="hidden" name="id" value={id} />
          {status === "suspended" ? (
            <OpButton op="activate" className={MENU_ITEM} pending={pending}>
              {t("activate")}
            </OpButton>
          ) : (
            <OpButton op="suspend" className={MENU_ITEM} pending={pending || self} confirm={t("confirmSuspend", { email })}>
              {t("suspend")}
            </OpButton>
          )}
          <OpButton op="signout" className={MENU_ITEM} pending={pending}>
            {t("signOutAll")}
          </OpButton>
          <OpButton op="resetPassword" className={MENU_ITEM} pending={pending} confirm={t("confirmReset", { email })}>
            {t("resetPassword")}
          </OpButton>
          <div className="my-1 border-t border-[var(--border)]" />
          <OpButton
            op="delete"
            className={`${MENU_ITEM} text-[#e8705a]`}
            pending={pending || self}
            confirm={t("confirmDelete", { email })}
          >
            {t("delete")}
          </OpButton>
        </form>
      </details>
      <div className="max-w-[320px] text-right">
        <Feedback state={state} />
      </div>
    </div>
  );
}

const CREATE_ERROR = {
  missing: "msg.missing",
  email: "createErrorEmail",
  short: "createErrorShort",
  taken: "createErrorTaken",
  forbidden: "msg.forbidden",
  unknown: "msg.unknown",
} as const;

/** Form tao tai khoan: de trong mat khau -> tu sinh, hien mot lan de copy. */
export function CreateUserPanel() {
  const t = useTranslations("users");
  const [state, action, pending] = useActionState<CreateState, FormData>(createUserAction, {
    ok: false,
    error: null,
    password: null,
    email: "",
  });
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  const field =
    "w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm outline-none focus:border-[var(--accent)]";

  return (
    <div>
      <form ref={formRef} action={action} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.2fr_1.4fr_0.9fr_1.2fr_auto] lg:items-end">
        <label className="block">
          <span className="mb-1.5 block text-xs text-[var(--mute)]">{t("name")}</span>
          <input name="name" placeholder="Nguyễn Văn A" className={field} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs text-[var(--mute)]">Email</span>
          <input name="email" type="email" required placeholder="ten@email.com" className={field} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs text-[var(--mute)]">{t("role")}</span>
          <select name="role" defaultValue="member" className={field}>
            <option value="member">{t("role_member")}</option>
            <option value="editor">{t("role_editor")}</option>
            <option value="owner">{t("role_owner")}</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs text-[var(--mute)]">{t("passwordOptional")}</span>
          <input name="password" type="text" minLength={8} autoComplete="off" placeholder={t("passwordAuto")} className={field} />
        </label>
        <button type="submit" disabled={pending} className={`${BTN_PRIMARY} h-[42px] px-4 text-sm`}>
          {pending ? "…" : t("create")}
        </button>
      </form>
      {state.error ? (
        <p role="alert" className="mt-3 text-sm text-[#e8705a]">
          {t(CREATE_ERROR[state.error] as "msg.unknown")}
        </p>
      ) : null}
      {state.ok && state.password ? (
        <div className="mt-3">
          <p className="text-sm">
            {t("createdFor")} <strong>{state.email}</strong>
          </p>
          <NewPassword password={state.password} />
        </div>
      ) : null}
    </div>
  );
}
