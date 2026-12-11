"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { CATEGORY_LABEL, MODULES } from "@/modules/registry";

type Entry = { id: string; label: string; hint: string; href: string; haystack: string };

/** Bo dau tieng Viet de go "dat ten" cung tim ra "Đặt tên file". */
const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .toLowerCase();

export default function CommandPalette({ onClose }: { onClose: () => void }) {
  const locale = useLocale() as "vi" | "en";
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  const entries: Entry[] = useMemo(() => {
    const tools = MODULES.map((m) => ({
      id: m.id,
      label: m.name[locale],
      hint: CATEGORY_LABEL[m.category][locale],
      href: `/workspace/${m.id}`,
      haystack: fold([m.name.vi, m.name.en, m.summary[locale], ...m.keywords].join(" ")),
    }));

    const pages = [
      { id: "ws", label: locale === "vi" ? "Bảng điều khiển" : "Dashboard", hint: "Workspace", href: "/workspace", haystack: "dashboard bang dieu khien workspace" },
      { id: "home", label: locale === "vi" ? "Trang chủ" : "Home", hint: locale === "vi" ? "Trang công khai" : "Public site", href: "/", haystack: "home trang chu" },
      { id: "work", label: locale === "vi" ? "Dự án" : "Work", hint: locale === "vi" ? "Trang công khai" : "Public site", href: "/work", haystack: "work du an project" },
    ];

    return [...tools, ...pages];
  }, [locale]);

  const results = useMemo(() => {
    const q = fold(query.trim());
    if (!q) return entries;
    return entries.filter((e) => e.haystack.includes(q) || fold(e.label).includes(q));
  }, [entries, query]);

  useEffect(() => setActive(0), [query]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        setActive((i) => Math.min(i + 1, results.length - 1));
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setActive((i) => Math.max(i - 1, 0));
      } else if (event.key === "Enter") {
        const target = results[active];
        if (target) {
          onClose();
          router.push(target.href);
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [results, active, onClose, router]);

  useEffect(() => {
    listRef.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 px-4 pt-[12vh]"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={locale === "vi" ? "Tìm nhanh" : "Quick search"}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[520px] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
      >
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={locale === "vi" ? "Tìm công cụ hoặc trang…" : "Search tools or pages…"}
          className="w-full border-b border-[var(--border)] bg-transparent px-5 py-4 text-base outline-none placeholder:text-[var(--mute)]"
        />
        {results.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-[var(--mute)]">
            {locale === "vi" ? "Không có kết quả" : "No results"}
          </p>
        ) : (
          <ul ref={listRef} className="max-h-[320px] overflow-y-auto py-2">
            {results.map((entry, i) => (
              <li key={entry.id}>
                <button
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onClick={() => {
                    onClose();
                    router.push(entry.href);
                  }}
                  className={`flex w-full items-center gap-3 px-5 py-3 text-left text-[15px] ${
                    i === active ? "bg-[var(--bg)] text-[var(--accent)]" : ""
                  }`}
                >
                  <span className="grow">{entry.label}</span>
                  <span className="text-xs text-[var(--mute)]">{entry.hint}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
