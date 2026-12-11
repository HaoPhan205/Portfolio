"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

/** Thay bang id video that cua ban. */
const VIDEO_ID = "ScMzIvxBSi4";
const FPS = 25;

/**
 * Facade pattern: truoc khi bam, trang khong tai mot byte nao cua trinh phat.
 * Mot embed YouTube thuong keo theo 500 KB - 1 MB JS ngay khi tai trang.
 *
 * Poster la khung ngam may quay dung bang CSS: light leak troi cham, hat phim,
 * goc khung, REC nhap nhay va timecode chay that. Timecode ghi thang vao
 * textContent (khong setState) va chi chay khi poster dang tren man hinh.
 */
export function Showreel() {
  const t = useTranslations("reel");
  const [playing, setPlaying] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const tc = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (playing || !box.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    let start = 0;
    const pad = (n: number) => String(n).padStart(2, "0");
    const tick = (now: number) => {
      if (!start) start = now;
      const frames = Math.floor(((now - start) / 1000) * FPS);
      const f = frames % FPS;
      const s = Math.floor(frames / FPS);
      if (tc.current) {
        tc.current.textContent = `00:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}:${pad(f)}`;
      }
      raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      if (entry.isIntersecting) raf = requestAnimationFrame(tick);
    });
    io.observe(box.current);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [playing]);

  return (
    <div className="scene">
      <div
        ref={box}
        className="tilt relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--color-ink-950)]"
      >
        {playing ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${VIDEO_ID}?autoplay=1&rel=0`}
            title={t("title")}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture"
            allowFullScreen
            className="aspect-video w-full"
          />
        ) : (
          <>
            <div style={{ aspectRatio: "16 / 9" }} className="grain relative w-full overflow-hidden">
              <span
                className="leak left-[8%] top-[10%] size-[55%] bg-teal-500/45"
                aria-hidden
              />
              <span
                className="leak right-[4%] bottom-[2%] size-[45%] bg-sky-500/30 [animation-delay:-7s] [animation-duration:18s]"
                aria-hidden
              />
              <span className="sr-only">{t("poster")}</span>

              {/* Khung ngam: bon goc, tam, vach chia ba */}
              <div className="pointer-events-none absolute inset-[5%] text-white/70" aria-hidden>
                {(["left-0 top-0 border-l-2 border-t-2", "right-0 top-0 border-r-2 border-t-2", "left-0 bottom-0 border-l-2 border-b-2", "right-0 bottom-0 border-r-2 border-b-2"] as const).map(
                  (pos) => (
                    <span key={pos} className={`absolute size-7 border-current ${pos}`} />
                  ),
                )}
                <span className="absolute inset-y-0 left-1/3 w-px bg-white/[0.07]" />
                <span className="absolute inset-y-0 left-2/3 w-px bg-white/[0.07]" />
                <span className="absolute inset-x-0 top-1/3 h-px bg-white/[0.07]" />
                <span className="absolute inset-x-0 top-2/3 h-px bg-white/[0.07]" />
              </div>

              <div className="pointer-events-none absolute left-[7%] top-[8%] z-[3] flex items-center gap-2 font-mono text-[11px] tracking-widest text-white/85 md:text-xs" aria-hidden>
                <span className="blink size-2 rounded-full bg-red-500" />
                REC
              </div>
              <div className="pointer-events-none absolute right-[7%] top-[8%] z-[3] font-mono text-[11px] tracking-widest text-white/85 tabular-nums md:text-xs" aria-hidden>
                <span ref={tc}>00:00:00:00</span>
                <span className="ml-3 text-white/50">{FPS}p</span>
              </div>
              <div className="pointer-events-none absolute bottom-[8%] right-[7%] z-[3] hidden font-mono text-xs tracking-widest text-white/60 sm:block" aria-hidden>
                ISO 800 · 1/50 · f2.8
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPlaying(true)}
              aria-label={t("play")}
              className="group absolute inset-0 z-[4] flex items-center justify-center"
            >
              <span className="relative flex size-[92px] items-center justify-center rounded-full bg-[var(--accent)] text-[var(--on-accent)] shadow-[0_0_60px_-6px_var(--accent)] transition-transform duration-300 group-hover:scale-110">
                <span className="absolute inset-0 animate-ping rounded-full bg-[var(--accent)] opacity-25 motion-reduce:hidden" />
                <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M8 5l12 7-12 7z" />
                </svg>
              </span>
            </button>
            <div className="pointer-events-none absolute bottom-[8%] left-[7%] z-[3] flex items-center gap-3.5 text-sm">
              <span className="font-medium text-white">{t("title")}</span>
              <span className="text-white/60">{t("duration")}</span>
            </div>
          </>
        )}
      </div>
      <p className="mt-3 text-[13px] text-[var(--mute)]">{t("note")}</p>
    </div>
  );
}
