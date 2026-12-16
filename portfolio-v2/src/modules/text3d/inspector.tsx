"use client";

import type { ReactNode } from "react";
import { ANIM_IN_LABEL, ANIM_OUT_LABEL } from "./anim";
import { FONTS, MATERIALS } from "./presets";
import type { AnimInId, AnimOutId, KeyKind, TextItem } from "./types";

export const KIND_LABEL: Record<KeyKind, string> = {
  price: "Giá",
  area: "Diện tích",
  count: "Số lượng",
  name: "Tên dự án",
  location: "Địa điểm",
  feature: "Tiện ích",
  custom: "Tự thêm",
};

const input =
  "w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 text-sm text-[var(--fg)] outline-none focus:border-[var(--accent)]";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[12px] font-medium text-[var(--mute)]">{label}</span>
      {children}
    </label>
  );
}

function Range(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  digits?: number;
  onChange: (v: number) => void;
  onCommit: () => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 flex justify-between text-[12px] font-medium text-[var(--mute)]">
        {props.label}
        <span className="font-mono tabular-nums text-[var(--fg)]">
          {props.value.toFixed(props.digits ?? 2)}
          {props.unit ?? ""}
        </span>
      </span>
      <input
        type="range"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        onChange={(e) => props.onChange(Number(e.target.value))}
        onPointerUp={props.onCommit}
        onKeyUp={props.onCommit}
        className="w-full accent-[var(--accent)]"
      />
    </label>
  );
}

function Seg<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="grid rounded-lg border border-[var(--border)] p-0.5" style={{ gridTemplateColumns: `repeat(${options.length},1fr)` }}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`rounded-md px-2 py-1.5 text-[13px] font-medium transition-colors ${
            value === o.value ? "bg-[var(--accent)] text-[var(--bg)]" : "text-[var(--mute)] hover:text-[var(--fg)]"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-[13px]">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="accent-[var(--accent)]" />
      {label}
    </label>
  );
}

type Props = {
  item: TextItem;
  hasAgent: boolean;
  /** commit=false: dang keo thanh truot, chua ghi lich su */
  onChange: (patch: Partial<TextItem>, commit?: boolean) => void;
  onCommit: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onPreview: () => void;
};

export function Inspector({ item, hasAgent, onChange, onCommit, onDelete, onDuplicate, onPreview }: Props) {
  const live = (patch: Partial<TextItem>) => onChange(patch, false);
  const set = (patch: Partial<TextItem>) => onChange(patch, true);

  return (
    <div className="flex flex-col gap-4">
      <Row label="Chữ (Enter để xuống dòng)">
        <textarea
          value={item.text}
          rows={2}
          spellCheck={false}
          onChange={(e) => live({ text: e.target.value.toUpperCase() })}
          onBlur={onCommit}
          className={`${input} resize-y text-base font-semibold`}
        />
      </Row>

      <div className="grid grid-cols-2 gap-3">
        <Row label="Lớp">
          <Seg
            value={item.layer}
            onChange={(v) => set({ layer: v })}
            options={[
              { value: "behind", label: "Sau lưng" },
              { value: "front", label: "Trước mặt" },
            ]}
          />
        </Row>
        <Row label="Loại">
          <select value={item.kind} onChange={(e) => set({ kind: e.target.value as KeyKind })} className={input}>
            {Object.entries(KIND_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </Row>
      </div>
      {item.layer === "behind" && !hasAgent ? (
        <p className="-mt-2 text-xs text-amber-500">Không thấy người trong đoạn này nên lớp sau lưng sẽ trông như lớp trước.</p>
      ) : null}

      <div className="grid grid-cols-2 gap-3">
        <Row label="Hiện lúc (giây)">
          <input
            type="number"
            step={0.05}
            min={0}
            value={Number(item.start.toFixed(2))}
            onChange={(e) => set({ start: Math.max(0, Math.min(item.end - 0.3, Number(e.target.value))) })}
            className={`${input} font-mono`}
          />
        </Row>
        <Row label="Tắt lúc (giây)">
          <input
            type="number"
            step={0.05}
            value={Number(item.end.toFixed(2))}
            onChange={(e) => set({ end: Math.max(item.start + 0.3, Number(e.target.value)) })}
            className={`${input} font-mono`}
          />
        </Row>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Row label="Hiệu ứng vào">
          <select value={item.animIn} onChange={(e) => set({ animIn: e.target.value as AnimInId })} className={input}>
            {Object.entries(ANIM_IN_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </Row>
        <Row label="Hiệu ứng ra">
          <select value={item.animOut} onChange={(e) => set({ animOut: e.target.value as AnimOutId })} className={input}>
            {Object.entries(ANIM_OUT_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </Row>
        <Range label="Thời lượng vào" value={item.inDur} min={0.15} max={1.5} step={0.05} unit="s" onChange={(v) => live({ inDur: v })} onCommit={onCommit} />
        <Range label="Thời lượng ra" value={item.outDur} min={0.1} max={1} step={0.05} unit="s" onChange={(v) => live({ outDur: v })} onCommit={onCommit} />
      </div>

      <div className="flex flex-wrap gap-x-5 gap-y-2">
        <Check label="Lơ lửng khi đứng" checked={item.idle} onChange={(v) => set({ idle: v })} />
        <Check label="Đẩy camera khi hiện" checked={item.punch} onChange={(v) => set({ punch: v })} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Row label="Chất liệu">
          <select value={item.material} onChange={(e) => set({ material: e.target.value as TextItem["material"] })} className={input}>
            {MATERIALS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </Row>
        <Row label="Font">
          <select value={item.font} onChange={(e) => set({ font: e.target.value as TextItem["font"] })} className={input}>
            {FONTS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
        </Row>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-3">
        <Range label="Cỡ (bề ngang)" value={item.size} min={0.2} max={1.2} step={0.01} onChange={(v) => live({ size: v })} onCommit={onCommit} />
        <Range label="Độ dày khối" value={item.depth} min={0.02} max={0.8} step={0.01} onChange={(v) => live({ depth: v })} onCommit={onCommit} />
        <Range label="Ngang" value={item.x} min={0} max={1} step={0.005} onChange={(v) => live({ x: v })} onCommit={onCommit} />
        <Range label="Dọc" value={item.y} min={0} max={1} step={0.005} onChange={(v) => live({ y: v })} onCommit={onCommit} />
        <Range label="Ngả trước sau" value={item.rotX} min={-45} max={45} step={1} unit="°" digits={0} onChange={(v) => live({ rotX: v })} onCommit={onCommit} />
        <Range label="Xoay ngang" value={item.rotY} min={-60} max={60} step={1} unit="°" digits={0} onChange={(v) => live({ rotY: v })} onCommit={onCommit} />
        <Range label="Nghiêng" value={item.rotZ} min={-30} max={30} step={1} unit="°" digits={0} onChange={(v) => live({ rotZ: v })} onCommit={onCommit} />
        <Range label="Bám theo người" value={item.follow} min={0} max={1} step={0.05} onChange={(v) => live({ follow: v })} onCommit={onCommit} />
      </div>

      <div className="flex flex-wrap gap-2 border-t border-[var(--border)] pt-4">
        <button type="button" onClick={onPreview} className="rounded-lg bg-[var(--accent)] px-3.5 py-2 text-sm font-medium text-[var(--bg)]">
          Xem đoạn này
        </button>
        <button type="button" onClick={onDuplicate} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-sm font-medium hover:border-[var(--accent)]">
          Nhân bản
        </button>
        <button type="button" onClick={onDelete} className="ml-auto rounded-lg border border-[var(--border)] px-3.5 py-2 text-sm font-medium text-red-500 hover:border-red-500">
          Xoá
        </button>
      </div>
    </div>
  );
}
