"use client";

import { useState, type ReactNode } from "react";

export function Panel({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
      {title ? (
        <h2 className="mb-5 text-[13px] font-medium uppercase tracking-[0.12em] text-[var(--mute)]">
          {title}
        </h2>
      ) : null}
      {children}
    </section>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-[13px] font-medium text-[var(--mute)]">{label}</span>
      {children}
      {hint ? <span className="mt-1.5 block text-xs text-[var(--mute)]">{hint}</span> : null}
    </label>
  );
}

const control =
  "w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg)] px-3.5 py-3 text-base text-[var(--fg)] outline-none transition-colors focus:border-[var(--accent)]";

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={control} />;
}

export function Select({
  options,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & {
  options: { value: string; label: string }[];
}) {
  return (
    <select {...props} className={control}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function Readout({
  label,
  value,
  mono = true,
  big = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
  big?: boolean;
}) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3.5">
      <p className="mb-1 text-xs uppercase tracking-[0.1em] text-[var(--mute)]">{label}</p>
      <p
        className={`${mono ? "font-mono" : ""} ${
          big ? "text-2xl" : "text-lg"
        } font-medium tabular-nums`}
      >
        {value}
      </p>
    </div>
  );
}

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      setTimeout(() => setDone(false), 1600);
    } catch {
      /* trinh duyet tu choi clipboard: bo qua */
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="rounded-[10px] border border-[var(--border)] px-4 py-2.5 text-sm font-medium transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
    >
      {done ? "Đã copy ✓" : label}
    </button>
  );
}
