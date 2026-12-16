"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { registerAction, type RegisterState } from "@/lib/auth-actions";
import { ErrorText, FIELD, Label, PasswordInput, Submit } from "../login/login-form";

const ERROR = {
  missing: "regErrorMissing",
  email: "setupErrorEmail",
  short: "setupErrorShort",
  mismatch: "setupErrorMismatch",
  taken: "regErrorTaken",
  unknown: "loginUnknown",
} as const;

export function RegisterForm() {
  const t = useTranslations("workspace");
  const [state, action, pending] = useActionState<RegisterState, FormData>(registerAction, {
    error: null,
    done: false,
    name: "",
    email: "",
    note: "",
  });

  if (state.done) {
    return (
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6" role="status">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-[color-mix(in_oklab,var(--accent)_15%,transparent)] text-[var(--accent)]">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
        </span>
        <h2 className="mt-5 text-xl font-bold">{t("regDoneTitle")}</h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--mute)]">
          {t("regDoneLead", { email: state.email })}
        </p>
        <ol className="mt-5 flex flex-col gap-3 text-sm">
          {(["regStep1", "regStep2", "regStep3"] as const).map((k, i) => (
            <li key={k} className="flex items-center gap-3">
              <span
                className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  i === 0
                    ? "bg-[var(--accent)] text-[var(--on-accent)]"
                    : "border border-[var(--border)] text-[var(--mute)]"
                }`}
              >
                {i === 0 ? "✓" : i + 1}
              </span>
              <span className={i === 0 ? "" : "text-[var(--mute)]"}>{t(k)}</span>
            </li>
          ))}
        </ol>
        <Link
          href="/login"
          className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-[var(--accent)]"
        >
          {t("regBackToLogin")} →
        </Link>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      {/* Bay bot: an voi nguoi that va trinh doc man hinh */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      <label className="block">
        <Label>{t("name")}</Label>
        <input type="text" name="name" autoComplete="name" required autoFocus defaultValue={state.name} key={`n-${state.name}`} placeholder="Nguyễn Văn A" className={FIELD} />
      </label>
      <label className="block">
        <Label>{t("email")}</Label>
        <input type="email" name="email" autoComplete="email" required defaultValue={state.email} key={`e-${state.email}`} placeholder="ban@email.com" className={FIELD} />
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
      <label className="block">
        <Label hint={t("optional")}>{t("regNote")}</Label>
        <textarea
          name="note"
          rows={3}
          maxLength={500}
          defaultValue={state.note}
          key={`m-${state.note}`}
          placeholder={t("regNotePlaceholder")}
          className={`${FIELD} resize-y`}
        />
      </label>
      {state.error ? <ErrorText>{t(ERROR[state.error])}</ErrorText> : null}
      <Submit pending={pending} label={t("regSubmit")} />
      <p className="mt-2 text-center text-sm text-[var(--mute)]">
        {t("haveAccount")}{" "}
        <Link href="/login" className="font-medium text-[var(--accent)]">
          {t("loginSubmit")}
        </Link>
      </p>
    </form>
  );
}
