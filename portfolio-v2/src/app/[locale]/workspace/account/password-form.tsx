"use client";

import { useActionState, useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { changePasswordAction, type PasswordState } from "@/lib/auth-actions";

const ERROR = {
  missing: "loginMissing",
  short: "setupErrorShort",
  mismatch: "setupErrorMismatch",
  same: "pwErrorSame",
  wrong: "pwErrorWrong",
  locked: "loginLocked",
  forbidden: "loginUnknown",
  unknown: "loginUnknown",
} as const;

export function PasswordForm() {
  const t = useTranslations("workspace");
  const [state, action, pending] = useActionState<PasswordState, FormData>(changePasswordAction, {
    ok: false,
    error: null,
  });
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) form.current?.reset();
  }, [state]);

  const field =
    "w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm outline-none focus:border-[var(--accent)]";

  return (
    <form ref={form} action={action} className="grid gap-3 sm:grid-cols-3 sm:items-end">
      <label className="block">
        <span className="mb-1.5 block text-xs text-[var(--mute)]">{t("pwCurrent")}</span>
        <input type="password" name="current" autoComplete="current-password" required className={field} />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-xs text-[var(--mute)]">{t("pwNew")}</span>
        <input type="password" name="next" autoComplete="new-password" minLength={8} required className={field} />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-xs text-[var(--mute)]">{t("confirmPassword")}</span>
        <input type="password" name="confirm" autoComplete="new-password" minLength={8} required className={field} />
      </label>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-[var(--on-accent)] disabled:opacity-60"
        >
          {pending ? "…" : t("pwSubmit")}
        </button>
        {state.error ? (
          <p role="alert" className="text-sm text-[#e8705a]">{t(ERROR[state.error])}</p>
        ) : state.ok ? (
          <p role="status" className="text-sm text-[var(--accent)]">{t("pwDone")}</p>
        ) : null}
      </div>
    </form>
  );
}
