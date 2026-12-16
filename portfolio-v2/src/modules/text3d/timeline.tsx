"use client";

import { useEffect, useRef } from "react";
import { ENERGY_STEP, type TextItem } from "./types";

type Props = {
  duration: number;
  energy: number[];
  items: TextItem[];
  time: number;
  selectedId: string | null;
  onSeek: (t: number) => void;
  onSelect: (id: string | null) => void;
  /** commit=false khi dang keo (chua ghi lich su undo) */
  onChange: (id: string, patch: Partial<TextItem>, commit: boolean) => void;
};

const ROW_H = 30;
const RULER = 18;
const MIN_LEN = 0.4;

function fmt(t: number) {
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(0).padStart(2, "0")}`;
}

export function Timeline({ duration, energy, items, time, selectedId, onSeek, onSelect, onChange }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const wave = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{
    id: string;
    mode: "move" | "start" | "end";
    x0: number;
    s0: number;
    e0: number;
    moved: boolean;
  } | null>(null);
  const scrub = useRef(false);

  const toT = (clientX: number) => {
    const r = box.current!.getBoundingClientRect();
    return Math.min(duration, Math.max(0, ((clientX - r.left) / r.width) * duration));
  };

  // song am luong lam nen
  useEffect(() => {
    const c = wave.current;
    const b = box.current;
    if (!c || !b) return;
    const draw = () => {
      const w = b.clientWidth;
      const h = ROW_H * 2;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      c.width = w * dpr;
      c.height = h * dpr;
      c.style.width = `${w}px`;
      c.style.height = `${h}px`;
      const ctx = c.getContext("2d")!;
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);
      const color = getComputedStyle(b).getPropertyValue("--mute") || "#888";
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.28;
      const per = duration / ENERGY_STEP / w;
      for (let x = 0; x < w; x++) {
        let v = 0;
        const a = Math.floor(x * per);
        for (let i = a; i < a + Math.max(1, per); i++) v = Math.max(v, energy[i] ?? 0);
        const bh = Math.max(1, v * h * 0.9);
        ctx.fillRect(x, (h - bh) / 2, 1, bh);
      }
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(b);
    return () => ro.disconnect();
  }, [energy, duration]);

  const onBarDown = (e: React.PointerEvent, it: TextItem) => {
    e.stopPropagation();
    const el = e.currentTarget as HTMLElement;
    const r = el.getBoundingClientRect();
    const edge = Math.min(8, r.width / 4);
    const mode = e.clientX - r.left < edge ? "start" : r.right - e.clientX < edge ? "end" : "move";
    drag.current = { id: it.id, mode, x0: e.clientX, s0: it.start, e0: it.end, moved: false };
    el.setPointerCapture(e.pointerId);
    onSelect(it.id);
  };

  const onBarMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const r = box.current!.getBoundingClientRect();
    const dt = ((e.clientX - d.x0) / r.width) * duration;
    if (Math.abs(e.clientX - d.x0) > 2) d.moved = true;
    const snap = (v: number) => Math.round(v * 20) / 20;
    let start = d.s0;
    let end = d.e0;
    if (d.mode === "move") {
      const len = d.e0 - d.s0;
      start = Math.min(duration - len, Math.max(0, snap(d.s0 + dt)));
      end = start + len;
    } else if (d.mode === "start") {
      start = Math.min(d.e0 - MIN_LEN, Math.max(0, snap(d.s0 + dt)));
    } else {
      end = Math.max(d.s0 + MIN_LEN, Math.min(duration, snap(d.e0 + dt)));
    }
    onChange(d.id, { start, end }, false);
    onSeek(d.mode === "end" ? end - 0.05 : start + 0.02);
  };

  const onBarUp = () => {
    const d = drag.current;
    drag.current = null;
    if (d?.moved) onChange(d.id, {}, true);
  };

  const ticks: number[] = [];
  const stepT = duration > 120 ? 10 : duration > 40 ? 5 : duration > 15 ? 2 : 1;
  for (let t = 0; t <= duration; t += stepT) ticks.push(t);

  return (
    <div className="select-none">
      <div
        ref={box}
        className="relative cursor-text overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg)]"
        style={{ height: RULER + ROW_H * 2 + 8 }}
        onPointerDown={(e) => {
          scrub.current = true;
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          onSelect(null);
          onSeek(toT(e.clientX));
        }}
        onPointerMove={(e) => scrub.current && onSeek(toT(e.clientX))}
        onPointerUp={() => (scrub.current = false)}
      >
        <div className="absolute inset-x-0 top-0 h-[18px] border-b border-[var(--border)]">
          {ticks.map((t) => (
            <span
              key={t}
              className="absolute top-0.5 -translate-x-1/2 font-mono text-[10px] text-[var(--mute)]"
              style={{ left: `${(t / duration) * 100}%` }}
            >
              {fmt(t)}
            </span>
          ))}
        </div>
        <canvas ref={wave} className="pointer-events-none absolute left-0" style={{ top: RULER + 4 }} />
        <span className="pointer-events-none absolute left-1.5 text-[10px] uppercase tracking-wider text-[var(--mute)]" style={{ top: RULER + 6 }}>
          Sau lưng
        </span>
        <span className="pointer-events-none absolute left-1.5 text-[10px] uppercase tracking-wider text-[var(--mute)]" style={{ top: RULER + ROW_H + 6 }}>
          Trước mặt
        </span>

        {items.map((it) => {
          const sel = it.id === selectedId;
          const top = RULER + 4 + (it.layer === "behind" ? 0 : ROW_H) + 3;
          return (
            <div
              key={it.id}
              onPointerDown={(e) => onBarDown(e, it)}
              onPointerMove={onBarMove}
              onPointerUp={onBarUp}
              title={`${it.text.replace(/\n/g, " · ")} — kéo để dời, kéo mép để cắt`}
              className={`absolute flex cursor-grab items-center overflow-hidden rounded-md border px-2 text-[11px] font-semibold whitespace-nowrap active:cursor-grabbing ${
                sel
                  ? "z-10 border-[var(--accent)] bg-[var(--accent)] text-[var(--bg)]"
                  : it.layer === "behind"
                    ? "border-amber-400/50 bg-amber-400/20 text-[var(--fg)]"
                    : "border-sky-400/50 bg-sky-400/20 text-[var(--fg)]"
              }`}
              style={{
                left: `${(it.start / duration) * 100}%`,
                width: `${((it.end - it.start) / duration) * 100}%`,
                top,
                height: ROW_H - 6,
              }}
            >
              <span className="pointer-events-none absolute inset-y-0 left-0 w-1.5 cursor-ew-resize bg-black/10" />
              {it.text.replace(/\n/g, " · ")}
              <span className="pointer-events-none absolute inset-y-0 right-0 w-1.5 cursor-ew-resize bg-black/10" />
            </div>
          );
        })}

        <div
          className="pointer-events-none absolute top-0 bottom-0 z-20 w-px bg-[var(--accent)]"
          style={{ left: `${(time / duration) * 100}%` }}
        >
          <span className="absolute -top-0 -left-[5px] h-2.5 w-2.5 rotate-45 bg-[var(--accent)]" />
        </div>
      </div>
    </div>
  );
}
