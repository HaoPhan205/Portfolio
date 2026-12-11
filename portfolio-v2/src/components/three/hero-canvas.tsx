"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

/**
 * Lop boc cho canh 3D. Thu tu tai:
 *   1. HTML + chu hero ve ngay (LCP khong doi gi ca)
 *   2. Trinh duyet ranh (requestIdleCallback) -> moi bat dau tai three.js
 *   3. Canvas tao xong -> mo dan vao
 *
 * May khong co WebGL: giu nguyen nen gradient CSS ben duoi, khong bao loi.
 */
const HeroScene = dynamic(() => import("./hero-scene"), { ssr: false });

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

function readTheme(): "dark" | "light" {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function HeroCanvas() {
  const box = useRef<HTMLDivElement>(null);
  const [mount, setMount] = useState(false);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(true);
  const [still, setStill] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    if (!hasWebGL()) return;

    setTheme(readTheme());
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    setStill(motion.matches);
    const onMotion = () => setStill(motion.matches);
    motion.addEventListener("change", onMotion);

    // Theme doi bang class tren <html> -> nghe thang class do.
    const mo = new MutationObserver(() => setTheme(readTheme()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    const io = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting), {
      rootMargin: "80px",
    });
    if (box.current) io.observe(box.current);

    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 300));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const id = idle(() => setMount(true), { timeout: 1500 });

    return () => {
      motion.removeEventListener("change", onMotion);
      mo.disconnect();
      io.disconnect();
      cancel(id);
    };
  }, []);

  return (
    <div
      ref={box}
      aria-hidden
      className="hero-canvas pointer-events-none absolute inset-0 -z-10 transition-opacity duration-[1400ms] ease-out"
      style={{ opacity: ready ? 1 : 0 }}
    >
      {mount && (
        <HeroScene theme={theme} active={active} still={still} onReady={() => setReady(true)} />
      )}
    </div>
  );
}
