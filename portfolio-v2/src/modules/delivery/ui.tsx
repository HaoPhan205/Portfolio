"use client";

import { useMemo, useState } from "react";
import { Field, Panel, Readout, Select, TextInput } from "../ui-kit";
import { PLATFORMS, getPlatform } from "./specs";

const options = PLATFORMS.map((p) => ({ value: p.id, label: p.name }));

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

function LedCalculator() {
  const [w, setW] = useState("1920");
  const [h, setH] = useState("512");

  const result = useMemo(() => {
    const pw = Number(w);
    const ph = Number(h);
    if (!pw || !ph || pw < 1 || ph < 1) return null;
    const g = gcd(pw, ph);
    return {
      ratio: `${pw / g}:${ph / g}`,
      decimal: (pw / ph).toFixed(3),
      megapixel: ((pw * ph) / 1_000_000).toFixed(2),
      even: pw % 2 === 0 && ph % 2 === 0,
    };
  }, [w, h]);

  return (
    <div className="mt-6 border-t border-[var(--border)] pt-6">
      <h3 className="mb-4 text-[13px] font-medium uppercase tracking-[0.12em] text-[var(--mute)]">
        Máy tính tỷ lệ bảng LED
      </h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Số pixel ngang">
          <TextInput value={w} onChange={(e) => setW(e.target.value)} inputMode="numeric" />
        </Field>
        <Field label="Số pixel dọc">
          <TextInput value={h} onChange={(e) => setH(e.target.value)} inputMode="numeric" />
        </Field>
      </div>
      {result ? (
        <>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <Readout label="Tỷ lệ" value={result.ratio} />
            <Readout label="Thập phân" value={result.decimal} />
            <Readout label="Megapixel" value={result.megapixel} />
          </div>
          {!result.even ? (
            <p className="mt-4 rounded-xl border border-[#3a2a1c] bg-[#1a1410] p-4 text-sm leading-relaxed text-[#d9c4a6]">
              Có cạnh là số lẻ. H.264 cần cạnh chia hết cho 2 — nhiều encoder sẽ tự
              làm tròn và làm hình bị méo hoặc lệch một pixel. Nên dựng ở kích thước
              chẵn gần nhất rồi căn giữa.
            </p>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

export function DeliveryTool() {
  const [id, setId] = useState("youtube");
  const platform = getPlatform(id);

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <Panel title="Nền tảng">
        <Field label="Giao cho đâu">
          <Select value={id} onChange={(e) => setId(e.target.value)} options={options} />
        </Field>
        <p className="mt-5 text-sm leading-relaxed text-[var(--mute)]">{platform.tagline}</p>
        {platform.source ? (
          <a
            href={platform.source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 block break-words text-[13px] text-[var(--accent)]"
          >
            Nguồn: {platform.source.label}
          </a>
        ) : null}
        <p className="mt-5 text-xs leading-relaxed text-[var(--mute)]">
          Thông số nền tảng thay đổi theo thời gian. Trước đợt giao file quan trọng,
          mở lại trang nguồn để đối chiếu.
        </p>
      </Panel>

      <div className="flex flex-col gap-6">
        <Panel title={`Thông số xuất — ${platform.name}`}>
          <table className="w-full text-sm">
            <tbody>
              {platform.rows.map((row, i) => (
                <tr
                  key={row.label}
                  className={i === 0 ? "" : "border-t border-[var(--border)]"}
                >
                  <th
                    scope="row"
                    className="py-3.5 pr-4 text-left align-top font-medium text-[var(--mute)]"
                  >
                    {row.label}
                  </th>
                  <td className="py-3.5 align-top">
                    <span className="font-medium">{row.value}</span>
                    {row.note ? (
                      <span className="mt-1 block text-[13px] text-[var(--mute)]">
                        {row.note}
                      </span>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {platform.id === "led" ? <LedCalculator /> : null}
        </Panel>

        <Panel title="Kiểm trước khi gửi">
          <ul className="flex flex-col gap-3.5">
            {platform.checklist.map((item) => (
              <li key={item} className="flex gap-3 text-[15px] leading-relaxed">
                <span
                  aria-hidden="true"
                  className="mt-2 size-1.5 shrink-0 rounded-full bg-[var(--accent)]"
                />
                {item}
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
