/**
 * Cho anh. Khi co anh that, thay bang next/image:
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
 */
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
  return (
    <div
      style={{ aspectRatio: ratio }}
      className={`flex w-full items-center justify-center bg-[var(--surface)] text-sm text-[var(--mute)] ${
        inner ? "lift" : ""
      } ${className}`}
    >
      {label}
    </div>
  );
}
