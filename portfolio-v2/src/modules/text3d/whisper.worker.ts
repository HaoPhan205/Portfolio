/// <reference lib="webworker" />
/**
 * Whisper chay trong Web Worker de trang khong bi dung khi dang nghe.
 * Model tai tu Hugging Face lan dau, sau do nam trong Cache Storage cua trinh duyet.
 */
import { pipeline, type AutomaticSpeechRecognitionPipeline } from "@huggingface/transformers";

type RunMsg = {
  type: "run";
  audio: Float32Array;
  model: string;
  device: "webgpu" | "wasm";
  dtype: Record<string, string> | string;
};

let asr: AutomaticSpeechRecognitionPipeline | null = null;
let loadedKey = "";

const post = (m: unknown) => (self as unknown as DedicatedWorkerGlobalScope).postMessage(m);

self.onmessage = async (e: MessageEvent<RunMsg>) => {
  const msg = e.data;
  if (msg.type !== "run") return;
  try {
    const key = `${msg.model}|${msg.device}|${JSON.stringify(msg.dtype)}`;
    if (!asr || loadedKey !== key) {
      post({ type: "status", text: "load" });
      asr = (await pipeline("automatic-speech-recognition", msg.model, {
        device: msg.device,
        dtype: msg.dtype as never,
        progress_callback: (p: { status: string; file?: string; loaded?: number; total?: number }) => {
          if (p.status === "progress" && p.total) {
            post({ type: "download", file: p.file, loaded: p.loaded, total: p.total });
          }
        },
      })) as AutomaticSpeechRecognitionPipeline;
      loadedKey = key;
    }
    post({ type: "status", text: "listen" });
    const out = await asr(msg.audio, {
      language: "vietnamese",
      task: "transcribe",
      return_timestamps: "word",
      chunk_length_s: 30,
      stride_length_s: 5,
    });
    const res = Array.isArray(out) ? out[0] : out;
    post({ type: "done", text: res.text, chunks: res.chunks ?? [] });
  } catch (err) {
    post({ type: "error", message: err instanceof Error ? err.message : String(err) });
  }
};
