"use client";

import { useRef } from "react";
import {
  LazyMotion,
  MotionConfig,
  domAnimation,
  m,
  useMotionValue,
  useSpring,
  type Variants,
} from "motion/react";

/**
 * Cac manh chuyen dong nho dung Motion. LazyMotion + domAnimation thay cho
 * motion.* day du -> chi keo phan animation can thiet (~15 KB gzip).
 * MotionConfig reducedMotion="user": nguoi dung bat giam chuyen dong thi
 * bo transform, chi con fade.
 */
export function MotionRoot({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}

const line: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.055, delayChildren: 0.05 } },
};

const word: Variants = {
  hidden: { y: "105%", rotate: 4, opacity: 0 },
  show: {
    y: "0%",
    rotate: 0,
    opacity: 1,
    transition: { duration: 0.9, ease: [0.2, 0.7, 0.2, 1] },
  },
};

/** Tieu de tach tung chu, moi chu truot len tu sau mot mat na. */
export function SplitTitle({ lines, className }: { lines: string[]; className?: string }) {
  return (
    <MotionRoot>
      <m.h1 className={className} initial="hidden" animate="show" variants={line}>
        {lines.map((text, li) => (
          <span key={li} className="block">
            {text.split(" ").map((w, wi) => (
              <span key={wi} className="inline-block overflow-hidden pb-[0.08em] align-top">
                <m.span
                  variants={word}
                  className={`inline-block origin-bottom-left ${li === lines.length - 1 ? "text-gradient" : ""}`}
                >
                  {w}
                  {wi < text.split(" ").length - 1 ? " " : ""}
                </m.span>
              </span>
            ))}
          </span>
        ))}
      </m.h1>
    </MotionRoot>
  );
}

/** Boc mot nut/link: nut bi "hut" nhe ve phia con tro khi re chuot lai gan. */
export function Magnetic({
  children,
  strength = 0.3,
}: {
  children: React.ReactNode;
  strength?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 16, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 220, damping: 16, mass: 0.4 });

  return (
    <MotionRoot>
      <m.span
        ref={ref}
        className="inline-block"
        style={{ x: sx, y: sy }}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse" || !ref.current) return;
          const r = ref.current.getBoundingClientRect();
          x.set((e.clientX - (r.left + r.width / 2)) * strength);
          y.set((e.clientY - (r.top + r.height / 2)) * strength);
        }}
        onPointerLeave={() => {
          x.set(0);
          y.set(0);
        }}
      >
        {children}
      </m.span>
    </MotionRoot>
  );
}

const grid: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};

const item: Variants = {
  hidden: { opacity: 0, y: 28, filter: "blur(6px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.8, ease: [0.2, 0.7, 0.2, 1] },
  },
};

/** Luoi hien lan luot khi cuon toi. Chay ca tren Firefox (khong can animation-timeline). */
export function StaggerGrid({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <MotionRoot>
      <m.div
        className={className}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.25 }}
        variants={grid}
      >
        {children}
      </m.div>
    </MotionRoot>
  );
}

export function StaggerItem({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <m.div className={className} variants={item}>
      {children}
    </m.div>
  );
}
