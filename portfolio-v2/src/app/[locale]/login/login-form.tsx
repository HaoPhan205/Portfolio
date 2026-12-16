"use client";

import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import {
  loginAction,
  setupOwnerAction,
  type LoginState,
  type SetupState,
} from "@/lib/auth-actions";

export const FIELD =
  "w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3.5 text-base outline-none transition-[border-color,box-shadow] placeholder:text-[var(--mute)]/60 focus:border-[var(--accent)] focus:shadow-[0_0_0_4px_color-mix(in_oklab,var(--accent)_18%,transparent)]";

export function Label({ children, hint }: { children: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <span className="mb-2 flex items-baseline justify-between gap-3 text-[13px] font-medium text-[var(--mute)]">
      {children}
      {hint ? <span className="font-normal">{hint}</span> : null}
    </span>
  );
}

export function PasswordInput({
  name,
  autoComplete,
  minLength,
}: {
  name: string;
  autoComplete: string;
  minLength?: number;
}) {
  const t = useTranslations("workspace");
  const [shown, setShown] = useState(false);
  return (
    <span className="relative block">
      <input
        type={shown ? "text" : "password"}
        name={name}
        autoComplete={autoComplete}
        minLength={minLength}
        required
        className={`${FIELD} pr-12`}
      />
      <button
        type="button"
        onClick={() => setShown((v) => !v)}
        aria-label={shown ? t("hidePassword") : t("showPassword")}
        aria-pressed={shown}
        className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-[var(--mute)] transition-colors hover:text-[var(--fg)]"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
          <circle cx="12" cy="12" r="3" />
          {shown ? null : <path d="M4 20L20 4" />}
        </svg>
      </button>
    </span>
  );
}

export function Submit({ pending, label }: { pending: boolean; label: string }) {
  const t = useTranslations("workspace");
  return (
    <button
      type="submit"
      disabled={pending}
      className="mt-2 flex items-center justify-center gap-2.5 rounded-xl bg-[var(--accent)] px-5 py-4 text-base font-medium text-[var(--on-accent)] shadow-[0_10px_30px_-12px_var(--accent)] transition-[opacity,transform] active:scale-[0.99] disabled:opacity-60"
    >
      {pending ? (
        <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden />
      ) : null}
      {pending ? t("loginPending") : label}
      {pending ? null : (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      )}
    </button>
  );
}

export function ErrorText({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="flex items-start gap-2 rounded-xl bg-[#e8705a]/10 px-3.5 py-3 text-sm text-[#e8705a]">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="mt-0.5 shrink-0" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v5M12 16h.01" />
      </svg>
      {children}
    </p>
  );
}

const LOGIN_ERROR = {
  invalid: "loginError",
  locked: "loginLocked",
  missing: "loginMissing",
  pending: "loginPendingApproval",
  suspended: "loginSuspended",
  unknown: "loginUnknown",
} as const;

export function LoginForm({ locale, next }: { locale: string; next: string }) {
  const t = useTranslations("workspace");
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {
    error: null,
    email: "",
  });

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="next" value={next} />
      <label className="block">
        <Label>{t("email")}</Label>
        <input
          type="email"
          name="email"
          autoComplete="username"
          required
          autoFocus
          defaultValue={state.email}
          key={state.email}
          placeholder="ban@email.com"
          className={FIELD}
        />
      </label>
      <label className="block">
        <Label>{t("password")}</Label>
        <PasswordInput name="password" autoComplete="current-password" />
      </label>
      {state.error ? <ErrorText>{t(LOGIN_ERROR[state.error])}</ErrorText> : null}
      <Submit pending={pending} label={t("loginSubmit")} />
    </form>
  );
}

const SETUP_ERROR = {
  missing: "loginMissing",
  email: "setupErrorEmail",
  short: "setupErrorShort",
  mismatch: "setupErrorMismatch",
  exists: "setupErrorExists",
  unknown: "loginUnknown",
} as const;

export function SetupForm({ locale, next }: { locale: string; next: string }) {
  const t = useTranslations("workspace");
  const [state, action, pending] = useActionState<SetupState, FormData>(setupOwnerAction, {
    error: null,
    name: "",
    email: "",
  });

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="next" value={next} />
      <label className="block">
        <Label hint={t("optional")}>{t("name")}</Label>
        <input
          type="text"
          name="name"
          autoComplete="name"
          autoFocus
          defaultValue={state.name}
          key={`n-${state.name}`}
          placeholder="Eric Phan"
          className={FIELD}
        />
      </label>
      <label className="block">
        <Label>{t("email")}</Label>
        <input
          type="email"
          name="email"
          autoComplete="username"
          required
          defaultValue={state.email}
          key={`e-${state.email}`}
          placeholder="ban@email.com"
          className={FIELD}
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <Label hint={t("passwordMin")}>{t("password")}</Label>
          <PasswordInput name="password" autoComplete="new-password" minLength={8} />
        </label>
        <label className="block">
          <Label>{t("confirmPassword")}</Label>
          <PasswordInput name="confirm" autoComplete="new-password" minLength={8} />
        </label>
      </div>
      {state.error ? <ErrorText>{t(SETUP_ERROR[state.error])}</ErrorText> : null}
      <Submit pending={pending} label={t("setupSubmit")} />
    </form>
  );
}
