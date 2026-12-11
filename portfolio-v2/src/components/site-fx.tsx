"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { m, LazyMotion, domAnimation, useScroll, useSpring } from "motion/react";

/**
 * Hieu ung chung cho trang cong khai, gan MOT lan moi trang:
 *
 * - Lenis: cuon muot co quan tinh. Tat khi prefers-reduced-motion.
 * - Thanh tien do cuon o mep tren (motion useScroll + spring).
 * - Mot listener pointermove duy nhat cho ca trang (event delegation):
 *     .scene      -> nghieng the .tilt ben trong theo vi tri chuot
 *     .spotlight  -> den roi di theo chuot, dat --mx/--my
 *   Khong gan listener cho tung the, nen them bao nhieu the cung khong ton them.
 */
export function SiteFx() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    const lenis = reduce
      ? null
      : new Lenis({ autoRaf: true, anchors: true, lerp: 0.11 });

    if (reduce || !fine) {
      return () => lenis?.destroy();
    }

    let frame = 0;
    let last: PointerEvent | null = null;
    let tilted: HTMLElement | null = null;

    const apply = () => {
      frame = 0;
      const e = last;
      if (!e) return;
      const target = e.target as Element | null;

      const spot = target?.closest<HTMLElement>(".spotlight");
      if (spot) {
        const r = spot.getBoundingClientRect();
        spot.style.setProperty("--mx", `${e.clientX - r.left}px`);
        spot.style.setProperty("--my", `${e.clientY - r.top}px`);
      }

      const scene = target?.closest<HTMLElement>(".scene");
      const card = scene?.querySelector<HTMLElement>(".tilt") ?? null;
      if (tilted && tilted !== card) {
        tilted.style.removeProperty("--rx");
        tilted.style.removeProperty("--ry");
      }
      tilted = card;
      if (scene && card) {
        const r = scene.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width; // 0..1
        const py = (e.clientY - r.top) / r.height;
        card.style.setProperty("--rx", `${(0.5 - py) * 9}deg`);
        card.style.setProperty("--ry", `${(px - 0.5) * 12}deg`);
        card.style.setProperty("--gx", `${px * 100}%`);
        card.style.setProperty("--gy", `${py * 100}%`);
      }
    };

    const onMove = (e: PointerEvent) => {
      last = e;
      if (!frame) frame = requestAnimationFrame(apply);
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      document.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
      lenis?.destroy();
    };
  }, []);

  return (
    <LazyMotion features={domAnimation} strict>
      <ScrollProgress />
    </LazyMotion>
  );
}

function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: 0.3 });
  return (
    <m.div
      aria-hidden
      style={{ scaleX }}
      className="fixed inset-x-0 top-0 z-50 h-[2px] origin-left bg-gradient-to-r from-[var(--accent)] via-[var(--color-teal-300)] to-[var(--accent)]"
    />
  );
}
