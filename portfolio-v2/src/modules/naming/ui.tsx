"use client";

import { useMemo, useState } from "react";
import { CopyButton, Field, Panel, Readout, Select, TextInput } from "../ui-kit";

const SEPARATORS = [
  { value: "_", label: "Gạch dưới  PROJECT_SCENE_01" },
  { value: "-", label: "Gạch ngang  PROJECT-SCENE-01" },
  { value: ".", label: "Dấu chấm  PROJECT.SCENE.01" },
];

const CASES = [
  { value: "upper", label: "CHỮ HOA" },
  { value: "lower", label: "chữ thường" },
  { value: "keep", label: "Giữ nguyên" },
];

/** Bo dau tieng Viet va ky tu la — ten file co dau de vo khi qua may khac. */
function slugPart(s: string, mode: string) {
  const out = s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^a-zA-Z0-9]+/g, "")
    .trim();
  if (mode === "upper") return out.toUpperCase();
  if (mode === "lower") return out.toLowerCase();
  return out;
}

export function NamingTool() {
  const [project, setProject] = useState("FAM Brands");
  const [kind, setKind] = useState("Aroll");
  const [scene, setScene] = useState("03");
  const [take, setTake] = useState("02");
  const [date, setDate] = useState("2026-12-11");
  const [version, setVersion] = useState("1");
  const [sep, setSep] = useState("_");
  const [textCase, setTextCase] = useState("upper");
  const [ext, setExt] = useState("mp4");

  const filename = useMemo(() => {
    const parts = [
      slugPart(project, textCase),
      date.replace(/-/g, ""),
      slugPart(kind, textCase),
      scene ? `S${scene.padStart(2, "0")}` : "",
      take ? `T${take.padStart(2, "0")}` : "",
      version ? `v${version.padStart(2, "0")}` : "",
    ].filter(Boolean);
    return parts.join(sep) + (ext ? `.${ext.replace(/^\./, "")}` : "");
  }, [project, date, kind, scene, take, version, sep, textCase, ext]);

  const pattern = useMemo(
    () => ["DUAN", "YYYYMMDD", "LOAI", "Sxx", "Txx", "vxx"].join(sep),
    [sep],
  );

  const bashScript = useMemo(() => {
    const base = filename.replace(/\.[^.]+$/, "").replace(/T\d\d/, "T$(printf %02d $i)");
    return `# Doi ten hang loat trong thu muc hien tai theo thu tu file
# Chay thu truoc: bo chu "mv" o dong duoi de chi xem ket qua
i=1
for f in *.${ext}; do
  mv -n -- "$f" "${base}.${ext}"
  i=$((i+1))
done`;
  }, [filename, ext]);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Panel title="Thành phần tên">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Dự án">
            <TextInput value={project} onChange={(e) => setProject(e.target.value)} />
          </Field>
          <Field label="Ngày">
            <TextInput type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Loại" hint="Aroll, Broll, Interview, Drone…">
            <TextInput value={kind} onChange={(e) => setKind(e.target.value)} />
          </Field>
          <Field label="Đuôi file">
            <TextInput value={ext} onChange={(e) => setExt(e.target.value)} />
          </Field>
          <Field label="Scene">
            <TextInput value={scene} onChange={(e) => setScene(e.target.value)} inputMode="numeric" />
          </Field>
          <Field label="Take">
            <TextInput value={take} onChange={(e) => setTake(e.target.value)} inputMode="numeric" />
          </Field>
          <Field label="Phiên bản">
            <TextInput value={version} onChange={(e) => setVersion(e.target.value)} inputMode="numeric" />
          </Field>
          <Field label="Dấu phân cách">
            <Select value={sep} onChange={(e) => setSep(e.target.value)} options={SEPARATORS} />
          </Field>
        </div>
        <div className="mt-5">
          <Field label="Kiểu chữ">
            <Select
              value={textCase}
              onChange={(e) => setTextCase(e.target.value)}
              options={CASES}
            />
          </Field>
        </div>
      </Panel>

      <div className="flex flex-col gap-6">
        <Panel title="Kết quả">
          <Readout label="Tên file" value={filename} big />
          <div className="mt-3">
            <Readout label="Quy ước" value={`${pattern}.${ext}`} />
          </div>
          <div className="mt-4 flex gap-3">
            <CopyButton text={filename} label="Copy tên file" />
            <CopyButton text={`${pattern}.${ext}`} label="Copy quy ước" />
          </div>
          <p className="mt-5 text-sm leading-relaxed text-[var(--mute)]">
            Dấu tiếng Việt đã được bỏ tự động. Tên file có dấu hoặc có dấu cách rất
            dễ vỡ khi chuyển qua máy khác, qua ổ exFAT, hoặc khi đưa vào script —
            đây là lý do nên chuẩn hóa ngay từ lúc đổ thẻ.
          </p>
        </Panel>

        <Panel title="Script đổi tên hàng loạt">
          <pre className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 text-[13px] leading-relaxed">
            <code>{bashScript}</code>
          </pre>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <CopyButton text={bashScript} label="Copy script" />
            <span className="text-[13px] text-[var(--mute)]">
              macOS và Linux. <code>-n</code> để không ghi đè file sẵn có.
            </span>
          </div>
        </Panel>
      </div>
    </div>
  );
}
