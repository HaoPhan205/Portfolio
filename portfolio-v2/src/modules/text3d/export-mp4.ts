/**
 * Xuat MP4 thanh pham: giai ma tung khung chinh xac (WebCodecs), ghep chu,
 * ma hoa H.264, giu nguyen am thanh goc (copy, khong ma hoa lai).
 */
import {
  BlobSource,
  BufferTarget,
  Conversion,
  Input,
  ALL_FORMATS,
  Mp4OutputFormat,
  Output,
  QUALITY_HIGH,
  StreamTarget,
  type VideoSample,
} from "mediabunny";
import { Compositor } from "./compositor";
import { analysisSize } from "./media";
import { TextRenderer } from "./renderer";
import { PersonSegmenter } from "./segment";
import type { Project } from "./types";

export type ExportSize = "source" | "1080";

export function outputSize(p: Pick<Project, "width" | "height">, size: ExportSize) {
  if (size === "source") return { w: p.width, h: p.height };
  const k = 1080 / Math.min(p.width, p.height);
  const even = (v: number) => Math.round(v / 2) * 2;
  return k >= 1 ? { w: p.width, h: p.height } : { w: even(p.width * k), h: even(p.height * k) };
}

type SaveTarget = { writable: FileSystemWritableFileStream } | { download: string };

/** Hoi noi luu (Chrome): ghi thang ra dia, khong giu ca file 4K trong RAM. */
export async function pickSaveTarget(suggested: string): Promise<SaveTarget | null> {
  const w = window as Window & {
    showSaveFilePicker?: (o: unknown) => Promise<FileSystemFileHandle>;
  };
  if (!w.showSaveFilePicker) return { download: suggested };
  try {
    const handle = await w.showSaveFilePicker({
      suggestedName: suggested,
      types: [{ description: "MP4", accept: { "video/mp4": [".mp4"] } }],
    });
    return { writable: await handle.createWritable() };
  } catch {
    return null; // nguoi dung bam huy
  }
}

export async function exportMp4(opts: {
  file: File;
  project: Project;
  size: ExportSize;
  target: SaveTarget;
  onProgress: (p: number, fps: number) => void;
  signal: AbortSignal;
}) {
  const { file, project, size, target, onProgress, signal } = opts;
  const { w, h } = outputSize(project, size);

  const renderer = new TextRenderer();
  await renderer.prepare(project.items);
  const comp = new Compositor(renderer, w, h);
  const seg = await PersonSegmenter.create();
  await seg.ensureImage();
  const an = analysisSize(project.width, project.height, 640);
  const small = document.createElement("canvas");
  small.width = an.w;
  small.height = an.h;
  const sctx = small.getContext("2d")!;
  const needMask = project.items.some((i) => i.layer === "behind");

  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  const output = new Output({
    format: new Mp4OutputFormat({ fastStart: "writable" in target ? false : "in-memory" }),
    target: "writable" in target ? new StreamTarget(target.writable, { chunked: true }) : new BufferTarget(),
  });

  const first = await (await input.getPrimaryVideoTrack())!.getFirstTimestamp();
  const started = performance.now();
  let frames = 0;

  const conversion = await Conversion.init({
    input,
    output,
    video: {
      codec: "avc",
      bitrate: QUALITY_HIGH,
      width: w,
      height: h,
      fit: "fill",
      forceTranscode: true,
      processedWidth: w,
      processedHeight: h,
      process: (sample: VideoSample) => {
        const t = sample.timestamp - first;
        let mask = null;
        const active = project.items.some((i) => i.layer === "behind" && t >= i.start && t <= i.end);
        if (needMask && active) {
          sample.draw(sctx, 0, 0, an.w, an.h);
          mask = seg.segmentImage(small);
        }
        const out = comp.compose((c, cw, ch) => sample.draw(c, 0, 0, cw, ch), t, mask, project);
        frames++;
        return new VideoFrame(out, {
          timestamp: Math.round(sample.timestamp * 1e6),
          duration: Math.round(sample.duration * 1e6),
        });
      },
    },
    audio: { forceTranscode: false },
    showWarnings: false,
  });
  if (!conversion.isValid) {
    throw new Error(
      "Không xuất được: " + conversion.discardedTracks.map((d) => `${d.track.type}: ${d.reason}`).join(", "),
    );
  }
  conversion.onProgress = (p) => {
    const secs = (performance.now() - started) / 1000;
    onProgress(p, secs > 0 ? frames / secs : 0);
  };
  const abort = () => void conversion.cancel();
  signal.addEventListener("abort", abort);
  try {
    await conversion.execute();
  } finally {
    signal.removeEventListener("abort", abort);
    seg.close();
    renderer.destroy();
    input.dispose();
  }

  if ("download" in target) {
    const buf = (output.target as BufferTarget).buffer!;
    const url = URL.createObjectURL(new Blob([buf], { type: "video/mp4" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = target.download;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
}
