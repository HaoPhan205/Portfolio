/**
 * Xuat cho Final Cut Pro: mot thu muc gom
 *   - video goc (copy),
 *   - moi chu 3D mot file ProRes 4444 co alpha,
 *   - lop nguoi tach nen (ProRes 4444) cho doan co chu sau lung,
 *   - file .fcpxml dung san timeline: keo vao Final Cut la xong.
 *
 * ProRes ma hoa bang ffmpeg.wasm (WebCodecs khong co ProRes). Moi clip ma hoa
 * theo tung doan ngan roi noi lai, de RAM cua tab khong vuot ~1 GB.
 */
import { ALL_FORMATS, BlobSource, Input, VideoSampleSink } from "mediabunny";
import { Compositor } from "./compositor";
import { assignLanes, buildFcpxml, frameDuration } from "./fcpxml";
import { analysisSize } from "./media";
import { outputSize, type ExportSize } from "./export-mp4";
import { TextRenderer } from "./renderer";
import { PersonSegmenter } from "./segment";
import type { Project, TextItem } from "./types";

const CORE = "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm";
const SEG_FRAMES = 24;
const MAX_PERSON_CLIP = 4;

/** Phan API cua ffmpeg.wasm duoc dung o day */
type FFmpeg = {
  load(o: { coreURL: string; wasmURL: string }): Promise<boolean>;
  exec(args: string[]): Promise<number>;
  writeFile(name: string, data: Uint8Array | string): Promise<boolean>;
  readFile(name: string): Promise<Uint8Array | string>;
  deleteFile(name: string): Promise<boolean>;
};

async function toBlobURL(url: string, type: string) {
  const buf = await (await fetch(url)).arrayBuffer();
  return URL.createObjectURL(new Blob([buf], { type }));
}

let ffPromise: Promise<FFmpeg> | null = null;
function loadFFmpeg() {
  if (!ffPromise) {
    ffPromise = (async () => {
      // nap ngoai bundler, xem public/vendor/ffmpeg/README.txt
      const url = "/vendor/ffmpeg/index.js";
      const mod = (await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url)) as {
        FFmpeg: new () => FFmpeg;
      };
      const ff = new mod.FFmpeg();
      await ff.load({
        coreURL: await toBlobURL(`${CORE}/ffmpeg-core.js`, "text/javascript"),
        wasmURL: await toBlobURL(`${CORE}/ffmpeg-core.wasm`, "application/wasm"),
      });
      return ff;
    })();
    ffPromise.catch(() => (ffPromise = null));
  }
  return ffPromise;
}

type Dir = FileSystemDirectoryHandle;

export async function pickFolder(): Promise<Dir | null> {
  const w = window as Window & { showDirectoryPicker?: (o: unknown) => Promise<Dir> };
  if (!w.showDirectoryPicker) {
    throw new Error("Xuất cho Final Cut cần Chrome hoặc Edge trên máy tính (để ghi nhiều file vào một thư mục).");
  }
  try {
    return await w.showDirectoryPicker({ mode: "readwrite", id: "text3d-fcp" });
  } catch {
    return null;
  }
}

async function writeFile(dir: Dir, name: string, data: Blob | Uint8Array) {
  const h = await dir.getFileHandle(name, { create: true });
  const w = await h.createWritable();
  await w.write(data as FileSystemWriteChunkType);
  await w.close();
}

type Clip = {
  role: "behind" | "front" | "person";
  start: number;
  duration: number;
  file: string;
  name: string;
  item?: TextItem;
};

const safe = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .replace(/[^\w-]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 28) || "chu";

/** Hop cac khoang thoi gian chu sau lung -> cac doan can lop nguoi, cat <= 4s. */
function personSpans(items: TextItem[]) {
  const spans = items
    .filter((i) => i.layer === "behind")
    .map((i) => [i.start, i.end] as [number, number])
    .sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const s of spans) {
    const last = merged[merged.length - 1];
    if (last && s[0] <= last[1] + 0.05) last[1] = Math.max(last[1], s[1]);
    else merged.push([...s]);
  }
  const out: [number, number][] = [];
  for (const [a, b] of merged) {
    for (let t = a; t < b - 1e-3; t += MAX_PERSON_CLIP) out.push([t, Math.min(b, t + MAX_PERSON_CLIP)]);
  }
  return out;
}

export async function exportFcp(opts: {
  file: File;
  project: Project;
  dir: Dir;
  /** duong dan tuyet doi cua thu muc tren may, de FCPXML tro dung file */
  folderPath: string;
  size: ExportSize;
  onProgress: (label: string, p: number) => void;
  signal: AbortSignal;
}) {
  const { file, project, dir, folderPath, size, onProgress, signal } = opts;
  const check = () => {
    if (signal.aborted) throw new DOMException("Đã huỷ", "AbortError");
  };
  const { w, h } = outputSize(project, size);
  const [num, den] = frameDuration(project.fps);
  const fps = den / num;
  const frameDur = 1 / fps;
  const snap = (t: number) => Math.round(t * fps) / fps;

  // 1) danh sach clip
  const clips: Clip[] = [];
  const sorted = [...project.items].sort((a, b) => a.start - b.start);
  sorted.forEach((it, i) => {
    const start = snap(it.start);
    const name = `${String(i + 1).padStart(2, "0")}_${safe(it.text)}`;
    clips.push({
      role: it.layer,
      start,
      duration: Math.max(frameDur, snap(it.end) - start + frameDur),
      file: `chu_${name}.mov`,
      name: it.text.replace(/\n/g, " · "),
      item: it,
    });
  });
  personSpans(project.items).forEach(([a, b], i) => {
    const start = snap(a);
    clips.push({
      role: "person",
      start,
      duration: snap(b) - start + frameDur,
      file: `nguoi_${String(i + 1).padStart(2, "0")}.mov`,
      name: `Agent tách nền ${i + 1}`,
    });
  });
  const totalFrames = clips.reduce((s, c) => s + Math.round(c.duration * fps), 0);
  let doneFrames = 0;

  // 2) copy video goc (bo qua neu da co file cung ten, cung dung luong)
  onProgress("Chép video gốc vào thư mục", 0);
  let exists = false;
  try {
    const f = await (await dir.getFileHandle(file.name)).getFile();
    exists = f.size === file.size;
  } catch {
    /* chua co */
  }
  if (!exists) {
    const hnd = await dir.getFileHandle(file.name, { create: true });
    const wr = await hnd.createWritable();
    await file.stream().pipeTo(wr);
  }
  check();

  // 3) cong cu
  onProgress("Tải bộ mã hoá ProRes (~30 MB, lần đầu)", 0);
  const ff = await loadFFmpeg();
  const renderer = new TextRenderer();
  await renderer.prepare(project.items);
  const comp = new Compositor(renderer, w, h);
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  const track = (await input.getPrimaryVideoTrack())!;
  const first = await track.getFirstTimestamp();
  const sink = new VideoSampleSink(track);
  let seg: PersonSegmenter | null = null;
  const an = analysisSize(project.width, project.height, 640);
  const small = document.createElement("canvas");
  small.width = an.w;
  small.height = an.h;
  const sctx = small.getContext("2d")!;

  const toPng = (c: HTMLCanvasElement) =>
    new Promise<Uint8Array>((res, rej) =>
      c.toBlob(async (b) => (b ? res(new Uint8Array(await b.arrayBuffer())) : rej(new Error("PNG lỗi"))), "image/png"),
    );

  try {
    for (const clip of clips) {
      check();
      const n = Math.max(1, Math.round(clip.duration * fps));
      const times = Array.from({ length: n }, (_, k) => clip.start + k * frameDur);
      const segments: string[] = [];
      let buffered = 0;

      const flush = async () => {
        if (!buffered) return;
        const segName = `seg${segments.length}.mov`;
        const code = await ff.exec([
          "-framerate", `${den}/${num}`,
          "-i", "f%04d.png",
          "-c:v", "prores_ks",
          "-profile:v", "4444",
          "-pix_fmt", "yuva444p10le",
          "-alpha_bits", "16",
          "-vendor", "apl0",
          "-y", segName,
        ]);
        for (let k = 0; k < buffered; k++) await ff.deleteFile(`f${String(k).padStart(4, "0")}.png`);
        if (code !== 0) throw new Error(`Mã hoá ProRes lỗi (clip ${clip.name})`);
        segments.push(segName);
        buffered = 0;
      };

      const label = clip.role === "person" ? `Tách nền agent: ${clip.name}` : `Chữ: ${clip.name}`;
      if (clip.role === "person") {
        if (!seg) {
          seg = await PersonSegmenter.create();
          await seg.ensureImage();
        }
        let k = 0;
        for await (const sample of sink.samplesAtTimestamps(times.map((t) => t + first))) {
          check();
          if (sample) {
            sample.draw(sctx, 0, 0, an.w, an.h);
            const mask = seg.segmentImage(small);
            comp.personLayer((c, cw, ch) => sample.draw(c, 0, 0, cw, ch), mask, project.feather);
            sample.close();
          } else {
            comp.textLayer("front", -1, { ...project, items: [] });
          }
          await ff.writeFile(`f${String(buffered).padStart(4, "0")}.png`, await toPng(comp.out));
          buffered++;
          k++;
          doneFrames++;
          onProgress(label, doneFrames / totalFrames);
          if (buffered >= SEG_FRAMES) await flush();
        }
        void k;
      } else {
        const only = { ...project, items: [clip.item!] };
        for (const t of times) {
          check();
          comp.textLayer(clip.role, t, only);
          await ff.writeFile(`f${String(buffered).padStart(4, "0")}.png`, await toPng(comp.out));
          buffered++;
          doneFrames++;
          onProgress(label, doneFrames / totalFrames);
          if (buffered >= SEG_FRAMES) await flush();
        }
      }
      await flush();

      // noi cac doan (ProRes toan khung I nen copy thang, khong mat chat luong)
      let outName = segments[0];
      if (segments.length > 1) {
        await ff.writeFile("list.txt", segments.map((s) => `file '${s}'`).join("\n"));
        const code = await ff.exec(["-f", "concat", "-safe", "0", "-i", "list.txt", "-c", "copy", "-y", "clip.mov"]);
        if (code !== 0) throw new Error(`Nối clip lỗi (${clip.name})`);
        outName = "clip.mov";
      }
      const data = (await ff.readFile(outName)) as Uint8Array;
      await writeFile(dir, clip.file, data);
      for (const s of segments) await ff.deleteFile(s).catch(() => {});
      if (outName === "clip.mov") await ff.deleteFile("clip.mov").catch(() => {});
    }

    // 4) timeline
    const lanes = assignLanes(clips);
    const audio = await input.getPrimaryAudioTrack();
    const xml = buildFcpxml({
      projectName: `Chữ 3D – ${file.name.replace(/\.[^.]+$/, "")}`,
      folder: folderPath,
      mainFile: file.name,
      width: project.width,
      height: project.height,
      fps: project.fps,
      duration: project.duration,
      audio: audio ? { channels: audio.numberOfChannels, rate: audio.sampleRate } : null,
      overlaySize: { width: w, height: h },
      overlays: lanes.map((c) => ({
        file: c.file,
        name: c.name,
        start: c.start,
        duration: c.duration,
        lane: c.lane,
        role: c.role === "person" ? "person" : "text",
      })),
    });
    const xmlName = `${safe(file.name.replace(/\.[^.]+$/, ""))}_chu3d.fcpxml`;
    await writeFile(dir, xmlName, new Blob([xml], { type: "application/xml" }));
    onProgress("Xong", 1);
    return { xmlName, clips: clips.length, scaled: w !== project.width };
  } finally {
    seg?.close();
    renderer.destroy();
    input.dispose();
  }
}
