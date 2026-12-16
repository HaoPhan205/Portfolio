"use client";

import { useEffect, useRef, useState } from "react";
import { exportFcp, pickFolder } from "./export-fcp";
import { exportMp4, outputSize, pickSaveTarget, type ExportSize } from "./export-mp4";
import type { Project } from "./types";

type Job = { kind: "mp4" | "fcp"; label: string; p: number; eta?: string } | null;

const btn =
  "rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-[var(--bg)] disabled:opacity-40";
const ghost =
  "rounded-lg border border-[var(--border)] px-4 py-2.5 text-sm font-medium hover:border-[var(--accent)] disabled:opacity-40";
const input =
  "w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 text-sm text-[var(--fg)] outline-none focus:border-[var(--accent)]";

const PATH_KEY = "text3d-fcp-folder";

function eta(startedAt: number, p: number) {
  if (p < 0.02) return "";
  const left = ((performance.now() - startedAt) / p) * (1 - p) / 1000;
  if (left < 60) return `còn ~${Math.ceil(left)} giây`;
  return `còn ~${Math.ceil(left / 60)} phút`;
}

export function ExportPanel({ file, project, onBusy }: { file: File; project: Project; onBusy: (b: boolean) => void }) {
  const [size, setSize] = useState<ExportSize>("source");
  const [fcpSize, setFcpSize] = useState<ExportSize>("source");
  const [folder, setFolder] = useState("");
  const [job, setJob] = useState<Job>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    setFolder(localStorage.getItem(PATH_KEY) ?? "");
  }, []);

  const src = outputSize(project, "source");
  const hd = outputSize(project, "1080");
  const isBig = src.w !== hd.w;
  const behind = project.items.filter((i) => i.layer === "behind").length;

  const run = async (kind: "mp4" | "fcp", fn: (signal: AbortSignal, started: number) => Promise<string>) => {
    const ac = new AbortController();
    abort.current = ac;
    setMsg(null);
    onBusy(true);
    const started = performance.now();
    setJob({ kind, label: "Chuẩn bị…", p: 0 });
    try {
      const text = await fn(ac.signal, started);
      setMsg({ ok: true, text });
    } catch (e) {
      const err = e as Error;
      if (err.name === "AbortError" || err.name === "ConversionCanceledError") setMsg({ ok: false, text: "Đã huỷ." });
      else setMsg({ ok: false, text: err.message || String(e) });
    } finally {
      setJob(null);
      onBusy(false);
      abort.current = null;
    }
  };

  const mp4 = async () => {
    const name = `${file.name.replace(/\.[^.]+$/, "")}_chu3d.mp4`;
    const target = await pickSaveTarget(name);
    if (!target) return;
    await run("mp4", async (signal, started) => {
      await exportMp4({
        file,
        project,
        size,
        target,
        signal,
        onProgress: (p, fps) =>
          setJob({ kind: "mp4", label: `Đang dựng ${fps ? `${fps.toFixed(1)} khung/giây` : ""}`, p, eta: eta(started, p) }),
      });
      return `Đã xuất ${name}.`;
    });
  };

  const fcp = async () => {
    if (!folder.trim().startsWith("/")) {
      setMsg({ ok: false, text: "Điền đường dẫn thư mục trên máy (bắt đầu bằng /), xem hướng dẫn bên dưới." });
      return;
    }
    let dir: FileSystemDirectoryHandle | null;
    try {
      dir = await pickFolder();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
      return;
    }
    if (!dir) return;
    localStorage.setItem(PATH_KEY, folder.trim());
    await run("fcp", async (signal, started) => {
      const res = await exportFcp({
        file,
        project,
        dir: dir!,
        folderPath: folder.trim(),
        size: fcpSize,
        signal,
        onProgress: (label, p) => setJob({ kind: "fcp", label, p, eta: eta(started, p) }),
      });
      return `Đã ghi ${res.clips} clip và ${res.xmlName} vào thư mục “${dir!.name}”. Mở Final Cut Pro → File → Import → XML… rồi chọn file .fcpxml.`;
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <section>
        <h3 className="text-[15px] font-semibold">MP4 thành phẩm</h3>
        <p className="mt-1 text-[13px] leading-relaxed text-[var(--mute)]">
          Video đã ghép chữ, giữ nguyên tiếng gốc, đăng thẳng Reels/TikTok. H.264, bitrate cao.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <select value={size} onChange={(e) => setSize(e.target.value as ExportSize)} className={`${input} w-auto`} disabled={!!job}>
            <option value="source">Gốc {src.w}×{src.h}</option>
            {isBig ? <option value="1080">1080p {hd.w}×{hd.h} (nhanh hơn ~4 lần)</option> : null}
          </select>
          <button type="button" className={btn} disabled={!!job} onClick={mp4}>
            Xuất MP4
          </button>
        </div>
      </section>

      <section className="border-t border-[var(--border)] pt-5">
        <h3 className="text-[15px] font-semibold">Final Cut Pro (các lớp riêng)</h3>
        <p className="mt-1 text-[13px] leading-relaxed text-[var(--mute)]">
          Ghi vào một thư mục: video gốc, mỗi chữ một file ProRes 4444 nền trong suốt
          {behind ? `, lớp agent tách nền cho ${behind} đoạn chữ sau lưng` : ""}, và file .fcpxml dựng sẵn timeline.
          Cú đẩy camera không có trong bản này (làm lại bằng keyframe trong Final Cut nếu cần).
        </p>
        <label className="mt-3 block">
          <span className="mb-1 block text-[12px] font-medium text-[var(--mute)]">Đường dẫn thư mục sẽ chọn, trên máy Mac</span>
          <input
            value={folder}
            onChange={(e) => setFolder(e.target.value)}
            placeholder="/Users/ten-ban/Movies/Reel"
            className={`${input} font-mono`}
            disabled={!!job}
          />
          <span className="mt-1 block text-xs leading-relaxed text-[var(--mute)]">
            Trình duyệt không được biết đường dẫn thật của thư mục, nên cần bạn dán vào: trong Finder, chọn thư mục rồi bấm
            <kbd className="mx-1 rounded border border-[var(--border)] px-1">⌥ ⌘ C</kbd>(Copy as Pathname). Sai đường dẫn thì Final Cut
            vẫn mở được, chỉ cần bấm Relink Files.
          </span>
        </label>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <select value={fcpSize} onChange={(e) => setFcpSize(e.target.value as ExportSize)} className={`${input} w-auto`} disabled={!!job}>
            <option value="source">Lớp {src.w}×{src.h}</option>
            {isBig ? <option value="1080">Lớp {hd.w}×{hd.h} (nhanh, nhẹ)</option> : null}
          </select>
          <button type="button" className={btn} disabled={!!job || !project.items.length} onClick={fcp}>
            Chọn thư mục & xuất
          </button>
        </div>
        <p className="mt-2 text-xs text-[var(--mute)]">
          ProRes mã hoá bằng CPU trong trình duyệt: lớp 4K khoảng 1–2 khung/giây. Clip 60 giây với 15 chữ thường mất 10–20 phút.
        </p>
      </section>

      {job ? (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="truncate">{job.label}</span>
            <span className="shrink-0 font-mono text-xs text-[var(--mute)]">
              {Math.round(job.p * 100)}% {job.eta}
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--border)]">
            <div className="h-full bg-[var(--accent)] transition-[width]" style={{ width: `${job.p * 100}%` }} />
          </div>
          <button type="button" className={`${ghost} mt-3`} onClick={() => abort.current?.abort()}>
            Huỷ
          </button>
          <p className="mt-2 text-xs text-[var(--mute)]">Giữ tab này mở cho tới khi xong.</p>
        </div>
      ) : null}
      {msg ? (
        <p role={msg.ok ? "status" : "alert"} className={`text-sm leading-relaxed ${msg.ok ? "text-emerald-500" : "text-red-500"}`}>
          {msg.text}
        </p>
      ) : null}
    </div>
  );
}
