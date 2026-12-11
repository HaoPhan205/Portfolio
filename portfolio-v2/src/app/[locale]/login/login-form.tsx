"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { loginAction, type LoginState } from "@/lib/auth-actions";

const ERROR_KEY = {
  invalid: "loginError",
  locked: "loginLocked",
  missing: "loginMissing",
  unknown: "loginUnknown",
} as const;

export function LoginForm({ locale, next }: { locale: string; next: string }) {
  const t = useTranslations("workspace");
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {
    error: null,
    email: "",
  });

  const field =
    "w-full rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 text-base outline-none transition-colors focus:border-[var(--accent)]";

  return (
    <form action={action} className="mt-8 flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="next" value={next} />
      <label className="block">
        <span className="mb-2 block text-[13px] font-medium text-[var(--mute)]">{t("email")}</span>
        <input
          type="email"
          name="email"
          autoComplete="username"
          required
          autoFocus
          defaultValue={state.email}
          key={state.email}
          className={field}
        />
      </label>
      <label className="block">
        <span className="mb-2 block text-[13px] font-medium text-[var(--mute)]">
          {t("password")}
        </span>
        <input type="password" name="password" autoComplete="current-password" required className={field} />
      </label>

      {state.error ? (
        <p role="alert" className="text-sm text-[#e8705a]">
          {t(ERROR_KEY[state.error])}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="mt-1 rounded-[10px] bg-[var(--accent)] px-5 py-3.5 text-base font-medium text-[var(--on-accent)] transition-opacity disabled:opacity-60"
      >
        {pending ? t("loginPending") : t("loginSubmit")}
      </button>
    </form>
  );
}
