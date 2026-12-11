"use client";

import { useMemo, useState } from "react";
import { Field, Panel, Readout, Select, TextInput } from "../ui-kit";

/**
 * Bitrate cua cac codec la SO UOC, dung de du tru the nho va o cung.
 * Bitrate thuc phu thuoc may, do phan giai, fps va muc nen.
 * Luon do lai mot clip that roi nhan len, dung tin con so o day tuyet doi.
 */
const PRESETS = [
  { value: "50", label: "H.264 1080p — ~50 Mbps" },
  { value: "100", label: "H.265 4K — ~100 Mbps" },
  { value: "150", label: "H.264 4K bitrate cao — ~150 Mbps" },
  { value: "220", label: "ProRes 422 HQ 1080p — ~220 Mbps" },
  { value: "880", label: "ProRes 422 HQ 4K — ~880 Mbps" },
  { value: "custom", label: "Tự nhập" },
];

export function StorageTool() {
  const [preset, setPreset] = useState("50");
  const [custom, setCustom] = useState("50");
  const [minutes, setMinutes] = useState("90");
  const [cameras, setCameras] = useState("2");
  const [cardGb, setCardGb] = useState("128");
  const [copies, setCopies] = useState("2");
  const [proxy, setProxy] = useState(true);

  const result = useMemo(() => {
    const mbps = Number(preset === "custom" ? custom : preset);
    const mins = Number(minutes);
    const cams = Number(cameras);
    const card = Number(cardGb);
    const nCopies = Number(copies);

    if (!mbps || !mins || !cams || mbps < 0 || mins < 0 || cams < 0) return null;

    // Mbps = megabit/giay. 1 byte = 8 bit. GB o day la 10^9 byte, giong cach
    // nha san xuat the nho ghi dung luong.
    const gbPerCamera = (mbps * mins * 60) / 8 / 1000;
    const footage = gbPerCamera * cams;
    const proxySize = proxy ? footage * 0.08 : 0;
    const working = footage + proxySize;
    const backup = working * Math.max(0, nCopies - 1);

    return {
      mbps,
      gbPerCamera,
      footage,
      proxySize,
      working,
      total: working + backup,
      cards: card > 0 ? Math.ceil(gbPerCamera / (card * 0.95)) : null,
      cardLabel: card,
      minutesPerCard: card > 0 ? (card * 0.95 * 8 * 1000) / mbps / 60 : null,
    };
  }, [preset, custom, minutes, cameras, cardGb, copies, proxy]);

  const fmt = (n: number) =>
    n >= 1000 ? `${(n / 1000).toFixed(2)} TB` : `${n.toFixed(1)} GB`;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Panel title="Thông số buổi quay">
        <div className="flex flex-col gap-5">
          <Field label="Codec / bitrate">
            <Select
              value={preset}
              onChange={(e) => setPreset(e.target.value)}
              options={PRESETS}
            />
          </Field>
          {preset === "custom" ? (
            <Field label="Bitrate (Mbps)" hint="Đo một clip thật rồi chia cho thời lượng là chính xác nhất">
              <TextInput
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
                inputMode="decimal"
              />
            </Field>
          ) : null}
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Thời lượng quay (phút)" hint="Tổng thời gian máy chạy">
              <TextInput value={minutes} onChange={(e) => setMinutes(e.target.value)} inputMode="numeric" />
            </Field>
            <Field label="Số máy">
              <TextInput value={cameras} onChange={(e) => setCameras(e.target.value)} inputMode="numeric" />
            </Field>
            <Field label="Dung lượng thẻ (GB)">
              <TextInput value={cardGb} onChange={(e) => setCardGb(e.target.value)} inputMode="numeric" />
            </Field>
            <Field label="Số bản lưu" hint="2 = gốc + 1 backup">
              <TextInput value={copies} onChange={(e) => setCopies(e.target.value)} inputMode="numeric" />
            </Field>
          </div>
          <label className="flex items-center gap-3 text-[15px]">
            <input
              type="checkbox"
              checked={proxy}
              onChange={(e) => setProxy(e.target.checked)}
              className="size-5 accent-[var(--accent)]"
            />
            Tính thêm proxy để dựng (~8%)
          </label>
        </div>
      </Panel>

      <div className="flex flex-col gap-6">
        <Panel title="Cần mang theo">
          {result ? (
            <div className="flex flex-col gap-3">
              <Readout label="Tổng dung lượng phải chuẩn bị" value={fmt(result.total)} big />
              <div className="grid gap-3 sm:grid-cols-2">
                <Readout label="Footage gốc" value={fmt(result.footage)} />
                <Readout label="Mỗi máy" value={fmt(result.gbPerCamera)} />
                {proxy ? <Readout label="Proxy" value={fmt(result.proxySize)} /> : null}
                <Readout label="Bản backup" value={fmt(result.total - result.working)} />
              </div>
              {result.cards ? (
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  <Readout
                    label={`Thẻ ${result.cardLabel}GB mỗi máy`}
                    value={`${result.cards} thẻ`}
                  />
                  <Readout
                    label="Một thẻ quay được"
                    value={`${result.minutesPerCard!.toFixed(0)} phút`}
                  />
                </div>
              ) : null}
            </div>
          ) : (
            <p className="text-sm text-[var(--mute)]">Nhập số để xem kết quả.</p>
          )}
        </Panel>

        <Panel title="Cách tính và chỗ cần cẩn thận">
          <ul className="flex flex-col gap-3.5 text-[15px] leading-relaxed text-[var(--mute)]">
            <li>
              GB ở đây là 10⁹ byte — cùng cách nhà sản xuất thẻ ghi dung lượng, nên
              số thẻ tính ra khớp với thẻ bạn mua.
            </li>
            <li>
              Dung lượng thẻ đã trừ 5% cho format và file hệ thống, vì thẻ 128GB
              không bao giờ chứa đủ 128GB.
            </li>
            <li>
              Bitrate các codec là <strong className="text-[var(--fg)]">số ước</strong>.
              Cách chắc chắn: quay thử 1 phút đúng cấu hình buổi quay, xem file nặng
              bao nhiêu rồi nhân lên.
            </li>
            <li>
              Luôn mang dư. Thẻ đầy giữa buổi quay sự kiện là tình huống không sửa
              được — sự kiện không diễn lại.
            </li>
          </ul>
        </Panel>
      </div>
    </div>
  );
}
