/**
 * Doc video bang mediabunny (WebCodecs): thong so, am thanh, mau khung hinh.
 * Khong nap ca file vao RAM — 4K 1-2 GB van doc duoc.
 */
import {
  ALL_FORMATS,
  AudioBufferSink,
  BlobSource,
  CanvasSink,
  Input,
  type InputAudioTrack,
  type InputVideoTrack,
} from "mediabunny";
import { ENERGY_STEP, type AgentSample } from "./types";
import type { PersonSegmenter } from "./segment";

export type Probe = {
  input: Input;
  video: InputVideoTrack;
  audio: InputAudioTrack | null;
  duration: number;
  width: number;
  height: number;
  fps: number;
};

/** Dua fps do duoc ve gia tri chuan gan nhat (29.97 thay vi 29.96...). */
export function standardFps(v: number) {
  const STD = [23.976, 24, 25, 29.97, 30, 48, 50, 59.94, 60];
  let best = 30;
  for (const s of STD) if (Math.abs(s - v) < Math.abs(best - v)) best = s;
  return Math.abs(best - v) < 0.6 ? best : Math.round(v * 100) / 100;
}

export async function probe(file: File): Promise<Probe> {
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  const video = await input.getPrimaryVideoTrack();
  if (!video) throw new Error("File này không có hình.");
  if (!(await video.canDecode())) {
    throw new Error(`Trình duyệt không giải mã được video ${video.codec ?? ""}. Dùng Chrome bản mới hoặc xuất lại sang H.264/HEVC.`);
  }
  const audio = await input.getPrimaryAudioTrack();
  const duration = await input.computeDuration();
  const stats = await video.computePacketStats(120);
  return {
    input,
    video,
    audio,
    duration,
    width: video.displayWidth,
    height: video.displayHeight,
    fps: standardFps(stats.averagePacketRate || 30),
  };
}

/**
 * Am thanh -> mono 16 kHz cho Whisper, va duong am luong (RMS) de do nhan giong.
 */
export async function extractAudio(
  track: InputAudioTrack,
  duration: number,
  onProgress: (p: number) => void,
): Promise<{ pcm: Float32Array; energy: number[] }> {
  const sink = new AudioBufferSink(track);
  const rate = track.sampleRate;
  const mono = new Float32Array(Math.ceil((duration + 0.5) * rate));
  for await (const { buffer, timestamp } of sink.buffers()) {
    const off = Math.round(timestamp * rate);
    const ch = buffer.numberOfChannels;
    const data = Array.from({ length: ch }, (_, c) => buffer.getChannelData(c));
    for (let i = 0; i < buffer.length && off + i < mono.length; i++) {
      let v = 0;
      for (let c = 0; c < ch; c++) v += data[c][i];
      if (off + i >= 0) mono[off + i] = v / ch;
    }
    onProgress(Math.min(1, (timestamp + buffer.duration) / duration));
  }

  // Doi tan so mau bang OfflineAudioContext (loc chong rang cua san trong trinh duyet).
  const outLen = Math.ceil((mono.length / rate) * 16000);
  const ctx = new OfflineAudioContext(1, outLen, 16000);
  const src = ctx.createBuffer(1, mono.length, rate);
  src.copyToChannel(mono, 0);
  const node = ctx.createBufferSource();
  node.buffer = src;
  node.connect(ctx.destination);
  node.start();
  const rendered = await ctx.startRendering();
  const pcm = rendered.getChannelData(0).slice(0, Math.ceil(duration * 16000));

  // RMS moi ENERGY_STEP giay, chuan hoa theo phan vi 98 de tieng on nho khong lam nen.
  const win = Math.round(ENERGY_STEP * 16000);
  const energy: number[] = [];
  for (let i = 0; i < pcm.length; i += win) {
    let s = 0;
    const end = Math.min(pcm.length, i + win);
    for (let k = i; k < end; k++) s += pcm[k] * pcm[k];
    energy.push(Math.sqrt(s / Math.max(1, end - i)));
  }
  const sorted = [...energy].sort((a, b) => a - b);
  const ref = sorted[Math.floor(sorted.length * 0.98)] || 1;
  return { pcm, energy: energy.map((e) => Math.min(1, e / ref)) };
}

/** Kich thuoc anh nho dung de phan tich nguoi (giu ti le khung). */
export function analysisSize(w: number, h: number, long = 512) {
  const k = long / Math.max(w, h);
  return { w: Math.max(2, Math.round((w * k) / 2) * 2), h: Math.max(2, Math.round((h * k) / 2) * 2) };
}

/**
 * Do vi tri nguoi theo thoi gian: moi `step` giay mot mau, tren anh thu nho.
 */
export async function analyzeAgent(
  p: Probe,
  seg: PersonSegmenter,
  onProgress: (v: number) => void,
  step = 0.2,
): Promise<AgentSample[]> {
  const size = analysisSize(p.width, p.height);
  const sink = new CanvasSink(p.video, { width: size.w, height: size.h, fit: "fill", poolSize: 2 });
  const times: number[] = [];
  const first = await p.video.getFirstTimestamp();
  for (let t = 0; t < p.duration; t += step) times.push(first + t);

  await seg.loadFace();
  const out: AgentSample[] = [];
  let i = 0;
  for await (const wrapped of sink.canvasesAtTimestamps(times)) {
    const t = times[i++] - first;
    if (!wrapped) {
      out.push({ t, found: false, top: 0, bottom: 0, left: 0, right: 0, headX: 0.5, area: 0 });
      continue;
    }
    const cv = wrapped.canvas as HTMLCanvasElement | OffscreenCanvas;
    const prob = seg.segmentImage(cv);
    const face = seg.detectFace(cv, size.w, size.h);
    out.push({ t, ...seg.measure(prob.data, prob.w, prob.h), face });
    onProgress(i / times.length);
  }
  return out;
}
