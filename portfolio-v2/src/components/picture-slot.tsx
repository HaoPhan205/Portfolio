/**
 * Cho anh. Khi co anh that, thay phan nen gradient bang next/image:
 *
 *   <Image
 *     src={cover} alt={alt} fill
 *     sizes="(max-width: 768px) 100vw, 50vw"
 *     placeholder="blur"
 *     priority={isHero}      // DUNG dat priority cho nhieu hon 1 anh
 *     className="object-cover"
 *   />
 *
 * Luon giu aspect-ratio o the bao ngoai -> CLS = 0 ngay ca khi anh ve cham.
 *
 * Trong luc chua co anh, moi o co mot gradient rieng sinh tu label (cung
 * label -> cung mau, server render, 0 KB JS), nen trang van co nhip mau
 * thay vi mot day hop xam giong nhau.
 */
function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function PictureSlot({
  label,
  ratio = "16 / 9",
  className = "",
  inner = false,
}: {
  label: string;
  ratio?: string;
  className?: string;
  inner?: boolean;
}) {
  const h = hash(label);
  // Giu trong dai teal -> xanh duong de hop token mau cua web.
  const hueA = 165 + (h % 40);
  const hueB = 190 + ((h >>> 8) % 50);
  const ax = 15 + ((h >>> 4) % 50);
  const ay = 10 + ((h >>> 12) % 50);
  const bx = 45 + ((h >>> 16) % 45);
  const by = 40 + ((h >>> 20) % 50);

  return (
    <div
      style={{
        aspectRatio: ratio,
        backgroundImage: [
          `radial-gradient(55% 75% at ${ax}% ${ay}%, hsl(${hueA} 75% 45% / 0.55), transparent 70%)`,
          `radial-gradient(50% 65% at ${bx}% ${by}%, hsl(${hueB} 80% 50% / 0.35), transparent 70%)`,
          `linear-gradient(135deg, var(--surface), color-mix(in oklab, var(--surface), var(--accent) 10%))`,
        ].join(","),
      }}
      className={`grain relative flex w-full items-end overflow-hidden bg-[var(--surface)] ${
        inner ? "lift" : ""
      } ${className}`}
    >
      <span className="pointer-events-none absolute inset-4 rounded-lg border border-white/10" aria-hidden />
      <span className="relative z-[2] m-5 rounded-full border border-white/15 bg-black/25 px-3 py-1 text-xs text-white/80 backdrop-blur-md">
        {label}
      </span>
    </div>
  );
}
