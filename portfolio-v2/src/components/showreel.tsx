"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

/** Thay bang id video that cua ban. */
const VIDEO_ID = "ScMzIvxBSi4";

/**
 * Facade pattern: truoc khi bam, trang khong tai mot byte nao cua trinh phat.
 * Mot embed YouTube thuong keo theo 500 KB - 1 MB JS ngay khi tai trang.
 */
export function Showreel() {
  const t = useTranslations("reel");
  const [playing, setPlaying] = useState(false);

  return (
    <div className="scene">
      <div className="tilt relative overflow-hidden rounded-2xl border border-[var(--border)]">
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
            <div
              style={{ aspectRatio: "16 / 9" }}
              className="flex w-full items-center justify-center bg-[var(--surface)] text-sm text-[var(--mute)]"
            >
              {t("poster")}
            </div>
            <button
              type="button"
              onClick={() => setPlaying(true)}
              aria-label={t("play")}
              className="absolute inset-0 flex items-center justify-center"
            >
              <span className="flex size-[92px] items-center justify-center rounded-full bg-[var(--accent)] text-[var(--on-accent)] transition-transform duration-300 hover:scale-105">
                <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M8 5l12 7-12 7z" />
                </svg>
              </span>
            </button>
            <div className="pointer-events-none absolute bottom-6 left-7 flex items-center gap-3.5 text-sm">
              <span className="font-medium text-[var(--fg)]">{t("title")}</span>
              <span className="text-[var(--mute)]">{t("duration")}</span>
            </div>
          </>
        )}
      </div>
      <p className="mt-3 text-[13px] text-[var(--mute)]">{t("note")}</p>
    </div>
  );
}
