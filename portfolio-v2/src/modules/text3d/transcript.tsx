"use client";

import { useMemo, useState } from "react";
import type { TextItem, Word } from "./types";

type Props = {
  words: Word[];
  items: TextItem[];
  time: number;
  onSeek: (t: number) => void;
  onAdd: (from: number, to: number) => void;
  onEditWord: (index: number, text: string) => void;
};

export function Transcript({ words, items, time, onSeek, onAdd, onEditWord }: Props) {
  const [sel, setSel] = useState<[number, number] | null>(null);

  const owner = useMemo(() => {
    const m = new Map<number, TextItem>();
    for (const it of items) {
      if (!it.words) continue;
      for (let i = it.words[0]; i <= it.words[1]; i++) m.set(i, it);
    }
    return m;
  }, [items]);

  if (!words.length) {
    return (
      <p className="text-sm leading-relaxed text-[var(--mute)]">
        Không nghe được lời thoại (video không có tiếng, hoặc chỉ có nhạc). Vẫn thêm chữ được: bấm “Thêm chữ” ở tab Chữ.
      </p>
    );
  }

  const lo = sel ? Math.min(sel[0], sel[1]) : -1;
  const hi = sel ? Math.max(sel[0], sel[1]) : -1;

  return (
    <div>
      <p className="mb-3 text-xs leading-relaxed text-[var(--mute)]">
        Bấm một từ để tua tới đó. Giữ <kbd className="rounded border border-[var(--border)] px-1">Shift</kbd> bấm từ thứ hai để chọn cả cụm,
        rồi “Thêm chữ 3D”. Nhấp đúp để sửa từ nghe sai.
        <span className="ml-1 rounded bg-amber-400/25 px-1">Vàng</span> = đã thành chữ 3D.
      </p>
      <div className="max-h-[46vh] overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 leading-8">
        {words.map((w, i) => {
          const it = owner.get(i);
          const active = time >= w.start && time < w.end + 0.05;
          const picked = i >= lo && i <= hi;
          return (
            <button
              key={i}
              type="button"
              onClick={(e) => {
                onSeek(w.start);
                if (e.shiftKey && sel) setSel([sel[0], i]);
                else setSel([i, i]);
              }}
              onDoubleClick={() => {
                const v = window.prompt("Sửa từ", w.text.trim());
                if (v !== null && v.trim()) onEditWord(i, v.trim());
              }}
              className={`mr-1 rounded px-0.5 text-[15px] transition-colors ${
                picked
                  ? "bg-[var(--accent)] text-[var(--bg)]"
                  : it
                    ? "bg-amber-400/25"
                    : "hover:bg-[var(--border)]"
              } ${active ? "underline decoration-[var(--accent)] decoration-2 underline-offset-4" : ""}`}
            >
              {w.text.trim()}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          disabled={!sel}
          onClick={() => {
            if (!sel) return;
            onAdd(lo, hi);
            setSel(null);
          }}
          className="rounded-lg bg-[var(--accent)] px-3.5 py-2 text-sm font-medium text-[var(--bg)] disabled:opacity-40"
        >
          Thêm chữ 3D {sel ? `(${hi - lo + 1} từ)` : ""}
        </button>
        {sel ? (
          <span className="truncate text-sm text-[var(--mute)]">
            “{words.slice(lo, hi + 1).map((w) => w.text.trim()).join(" ")}”
          </span>
        ) : null}
      </div>
    </div>
  );
}
