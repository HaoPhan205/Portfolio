/**
 * Phia trang cua Whisper: chon model theo may, gui audio sang worker,
 * nhan tung tu kem thoi gian.
 */
import { ENERGY_STEP, type Word } from "./types";

export type ModelChoice = "turbo" | "small";

export const MODELS: Record<ModelChoice, { label: string; repo: string; sizeMb: number; needsGpu: boolean }> = {
  turbo: {
    label: "Chính xác — Whisper large-v3-turbo",
    repo: "onnx-community/whisper-large-v3-turbo_timestamped",
    sizeMb: 560,
    needsGpu: true,
  },
  small: {
    label: "Nhanh — Whisper small",
    repo: "onnx-community/whisper-small_timestamped",
    sizeMb: 250,
    needsGpu: false,
  },
};

export type GpuInfo = { webgpu: boolean; f16: boolean };

export async function detectGpu(): Promise<GpuInfo> {
  const gpu = (navigator as Navigator & { gpu?: { requestAdapter(): Promise<{ features: Set<string> } | null> } }).gpu;
  if (!gpu) return { webgpu: false, f16: false };
  try {
    const adapter = await gpu.requestAdapter();
    return { webgpu: !!adapter, f16: !!adapter?.features.has("shader-f16") };
  } catch {
    return { webgpu: false, f16: false };
  }
}

function plan(choice: ModelChoice, gpu: GpuInfo) {
  const m = MODELS[choice];
  if (gpu.webgpu) {
    const dtype =
      choice === "turbo"
        ? gpu.f16
          ? { encoder_model: "q4f16", decoder_model_merged: "q4f16" }
          : { encoder_model: "q4", decoder_model_merged: "q4" }
        : { encoder_model: gpu.f16 ? "fp16" : "fp32", decoder_model_merged: "q4" };
    return { repo: m.repo, device: "webgpu" as const, dtype };
  }
  // Khong co GPU: turbo qua cham tren CPU, tu ha xuong small luong tu hoa 8 bit.
  return {
    repo: MODELS.small.repo,
    device: "wasm" as const,
    dtype: { encoder_model: "q8", decoder_model_merged: "q8" },
  };
}

/**
 * Whisper co luc cat mot tu thanh nhieu manh: " 3" + ",2", " 85" + "m2".
 * Manh khong bat dau bang dau cach la phan tiep cua tu truoc -> gop lai.
 */
export function mergePieces(chunks: Word[]): Word[] {
  const out: Word[] = [];
  for (const c of chunks) {
    const prev = out[out.length - 1];
    if (prev && c.text.length && !/^\s/.test(c.text) && c.start - prev.end < 0.4) {
      prev.text += c.text;
      prev.end = Math.max(prev.end, c.end);
    } else {
      out.push({ ...c });
    }
  }
  return out;
}

export type TranscribeEvent =
  | { type: "status"; text: "load" | "listen" }
  | { type: "download"; file?: string; loaded: number; total: number };

/**
 * Nghe audio 16 kHz. Bo cac "tu" nam o doan gan nhu im lang: Whisper hay
 * bia ra cau "Hãy đăng ký kênh..." khi khong ai noi.
 */
export function transcribe(
  pcm: Float32Array,
  energy: number[],
  choice: ModelChoice,
  gpu: GpuInfo,
  onEvent: (e: TranscribeEvent) => void,
): { promise: Promise<Word[]>; cancel: () => void } {
  const worker = new Worker(new URL("./whisper.worker.ts", import.meta.url), { type: "module" });
  const p = plan(choice, gpu);
  const promise = new Promise<Word[]>((resolve, reject) => {
    worker.onmessage = (e) => {
      const m = e.data;
      if (m.type === "status" || m.type === "download") onEvent(m);
      else if (m.type === "error") {
        worker.terminate();
        reject(new Error(m.message));
      } else if (m.type === "done") {
        worker.terminate();
        const words: Word[] = mergePieces(
          (m.chunks as { text: string; timestamp: [number, number | null] }[]).map((c) => ({
            text: c.text,
            start: c.timestamp[0],
            end: c.timestamp[1] ?? c.timestamp[0] + 0.3,
          })),
        )
          .filter((w) => w.text.trim().length > 0)
          .filter((w) => {
            const a = Math.floor(w.start / ENERGY_STEP);
            const b = Math.max(a + 1, Math.ceil(w.end / ENERGY_STEP));
            let s = 0;
            for (let i = a; i < b && i < energy.length; i++) s = Math.max(s, energy[i]);
            return s > 0.04;
          });
        resolve(words);
      }
    };
    worker.onerror = (e) => {
      worker.terminate();
      reject(new Error(e.message || "Worker Whisper lỗi"));
    };
  });
  // copy de giu ban goc cho lan nghe lai
  const audio = pcm.slice();
  worker.postMessage({ type: "run", audio, model: p.repo, device: p.device, dtype: p.dtype }, [audio.buffer]);
  return { promise, cancel: () => worker.terminate() };
}
