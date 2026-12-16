"use client";

import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Compositor, type Mask } from "./compositor";
import { analysisSize } from "./media";
import { TextRenderer } from "./renderer";
import { PersonSegmenter } from "./segment";
import type { Project, TextItem } from "./types";

export type PlayerApi = {
  seek: (t: number) => void;
  toggle: () => void;
  play: () => void;
  pause: () => void;
  playRange: (from: number, to: number) => void;
};

type Props = {
  src: string;
  project: Project;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onMove: (id: string, x: number, y: number, commit: boolean) => void;
  onTime: (t: number) => void;
  segmenter: PersonSegmenter | null;
};

const MAX_H = 1400;

export const Player = forwardRef<PlayerApi, Props>(function Player(
  { src, project, selectedId, onSelect, onMove, onTime, segmenter },
  ref,
) {
  const video = useRef<HTMLVideoElement>(null);
  const view = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const comp = useRef<Compositor | null>(null);
  const renderer = useRef<TextRenderer | null>(null);
  const seg = useRef<PersonSegmenter | null>(segmenter);
  const small = useRef<HTMLCanvasElement | null>(null);
  const proj = useRef(project);
  const sel = useRef(selectedId);
  const stopAt = useRef<number | null>(null);
  const raf = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);
  const [time, setTime] = useState(0);
  const [glError, setGlError] = useState(false);

  proj.current = project;
  sel.current = selectedId;

  // segmenter: dung cai tu buoc phan tich, hoac tao moi khi mo lai du an da luu
  useEffect(() => {
    let alive = true;
    (async () => {
      const s = segmenter ?? (await PersonSegmenter.create().catch(() => null));
      if (!alive || !s) return;
      await s.ensureVideo();
      seg.current = s;
      schedule();
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [segmenter]);

  const draw = useCallback(() => {
    const v = video.current;
    const c = comp.current;
    const out = view.current;
    if (!v || !c || !out || v.readyState < 2) return;
    const p = proj.current;
    const t = v.currentTime;

    let mask: Mask | null = null;
    const needMask = p.items.some((i) => i.layer === "behind" && t >= i.start && t <= i.end);
    if (needMask && seg.current && small.current) {
      const sc = small.current;
      sc.getContext("2d")!.drawImage(v, 0, 0, sc.width, sc.height);
      try {
        mask = seg.current.segmentLive(sc);
      } catch {
        mask = null;
      }
    }
    c.compose((ctx, w, h) => ctx.drawImage(v, 0, 0, w, h), t, mask, p);
    const ctx = out.getContext("2d")!;
    ctx.drawImage(c.out, 0, 0);

    // khung chon (chi tren man hinh, khong co trong file xuat)
    const it = p.items.find((i) => i.id === sel.current);
    if (it && t >= it.start && t <= it.end) {
      const lines = it.text.split("\n").length;
      const bw = it.size * out.width;
      const bh = Math.min(0.34 * out.height, (0.07 * lines + 0.02) * out.height * (it.size / 0.8));
      ctx.save();
      ctx.strokeStyle = "rgba(255,255,255,.85)";
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = Math.max(1.5, out.width / 360);
      ctx.strokeRect(it.x * out.width - bw / 2, it.y * out.height - bh / 2, bw, bh);
      ctx.restore();
    }
  }, []);

  const schedule = useCallback(() => {
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(draw);
  }, [draw]);

  // tao renderer + compositor theo kich thuoc khung
  useEffect(() => {
    let r: TextRenderer;
    try {
      r = new TextRenderer();
    } catch {
      setGlError(true);
      return;
    }
    renderer.current = r;
    const an = analysisSize(project.width, project.height, 512);
    const sc = document.createElement("canvas");
    sc.width = an.w;
    sc.height = an.h;
    small.current = sc;

    const fit = () => {
      const b = box.current;
      const out = view.current;
      if (!b || !out) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      let h = Math.round(b.clientHeight * dpr);
      h = Math.min(h, MAX_H);
      const w = Math.round((h * project.width) / project.height);
      out.width = w;
      out.height = h;
      if (!comp.current) comp.current = new Compositor(r, w, h);
      else comp.current.resize(w, h);
      schedule();
    };
    fit();
    const ro = new ResizeObserver(fit);
    if (box.current) ro.observe(box.current);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf.current);
      r.destroy();
      renderer.current = null;
      comp.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.width, project.height]);

  // nap font roi ve lai moi khi danh sach chu doi
  useEffect(() => {
    const r = renderer.current;
    if (!r) return;
    let alive = true;
    r.sync(project.items);
    r.prepare(project.items).then(() => alive && schedule());
    return () => {
      alive = false;
    };
  }, [project, selectedId, schedule]);

  // vong lap khi dang phat: theo tung khung that cua video
  useEffect(() => {
    const v = video.current;
    if (!v || !playing) return;
    let handle = 0;
    const tick = () => {
      draw();
      const t = v.currentTime;
      setTime(t);
      onTime(t);
      if (stopAt.current !== null && t >= stopAt.current) {
        stopAt.current = null;
        v.pause();
        return;
      }
      handle = v.requestVideoFrameCallback(tick);
    };
    handle = v.requestVideoFrameCallback(tick);
    return () => v.cancelVideoFrameCallback(handle);
  }, [playing, draw, onTime]);

  useImperativeHandle(ref, () => ({
    seek: (t) => {
      const v = video.current;
      if (!v) return;
      v.currentTime = Math.max(0, Math.min(project.duration, t));
      setTime(v.currentTime);
    },
    toggle: () => {
      const v = video.current;
      if (!v) return;
      if (v.paused) void v.play();
      else v.pause();
    },
    play: () => void video.current?.play(),
    pause: () => video.current?.pause(),
    playRange: (from, to) => {
      const v = video.current;
      if (!v) return;
      v.currentTime = Math.max(0, from);
      stopAt.current = to;
      void v.play();
    },
  }));

  // keo chu trong khung hinh
  const dragRef = useRef<{ id: string; dx: number; dy: number; moved: boolean } | null>(null);
  const norm = (e: React.PointerEvent) => {
    const r = view.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
  };
  const hit = (x: number, y: number): TextItem | null => {
    const t = video.current?.currentTime ?? 0;
    const vis = project.items.filter((i) => t >= i.start && t <= i.end);
    const inside = (i: TextItem) => {
      const lines = i.text.split("\n").length;
      return Math.abs(x - i.x) < i.size / 2 + 0.02 && Math.abs(y - i.y) < 0.05 * lines + 0.04;
    };
    return vis.find((i) => i.id === selectedId && inside(i)) ?? vis.filter(inside).pop() ?? null;
  };

  const fmt = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, "0")}`;

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        ref={box}
        className="relative h-[min(68vh,760px)] max-w-full overflow-hidden rounded-2xl bg-black"
        style={{ aspectRatio: `${project.width} / ${project.height}` }}
      >
        <video
          ref={video}
          src={src}
          playsInline
          preload="auto"
          className="absolute inset-0 h-full w-full object-contain"
          onLoadedData={() => {
            setReady(true);
            schedule();
          }}
          onSeeked={() => {
            schedule();
            onTime(video.current!.currentTime);
          }}
          onPlay={() => setPlaying(true)}
          onPause={() => {
            setPlaying(false);
            schedule();
          }}
        />
        <canvas
          ref={view}
          className="absolute inset-0 h-full w-full cursor-crosshair touch-none"
          onPointerDown={(e) => {
            const p = norm(e);
            const it = hit(p.x, p.y);
            onSelect(it?.id ?? null);
            if (it) {
              dragRef.current = { id: it.id, dx: p.x - it.x, dy: p.y - it.y, moved: false };
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            }
          }}
          onPointerMove={(e) => {
            const d = dragRef.current;
            if (!d) return;
            const p = norm(e);
            d.moved = true;
            onMove(d.id, Math.min(1, Math.max(0, p.x - d.dx)), Math.min(1, Math.max(0, p.y - d.dy)), false);
          }}
          onPointerUp={(e) => {
            const d = dragRef.current;
            dragRef.current = null;
            if (d?.moved) {
              const p = norm(e);
              onMove(d.id, Math.min(1, Math.max(0, p.x - d.dx)), Math.min(1, Math.max(0, p.y - d.dy)), true);
            }
          }}
        />
        {!ready ? (
          <p className="absolute inset-0 grid place-items-center text-sm text-white/70">Đang mở video…</p>
        ) : null}
        {glError ? (
          <p className="absolute inset-x-3 bottom-3 rounded-md bg-black/70 p-2 text-xs text-white">
            Trình duyệt không chạy được WebGL nên chưa dựng được chữ 3D.
          </p>
        ) : null}
      </div>

      <div className="flex w-full max-w-[520px] items-center gap-3">
        <button
          type="button"
          onClick={() => {
            const v = video.current;
            if (!v) return;
            stopAt.current = null;
            if (v.paused) void v.play();
            else v.pause();
          }}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--accent)] text-[var(--bg)]"
          aria-label={playing ? "Tạm dừng" : "Phát"}
        >
          {playing ? (
            <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden><rect x="2" y="1" width="3.5" height="12" rx="1" /><rect x="8.5" y="1" width="3.5" height="12" rx="1" /></svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden><path d="M3 1.5v11l9.5-5.5z" /></svg>
          )}
        </button>
        <span className="font-mono text-xs tabular-nums text-[var(--mute)]">
          {fmt(time)} / {fmt(project.duration)}
        </span>
        <span className="ml-auto text-xs text-[var(--mute)]">Bấm chữ để chọn · kéo để dời</span>
      </div>
    </div>
  );
});
