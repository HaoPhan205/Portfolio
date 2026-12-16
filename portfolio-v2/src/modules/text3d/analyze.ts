/**
 * Chuoi phan tich khi tai video len:
 *   doc file -> tach am thanh -> nghe loi (Whisper) -> do vi tri nguoi -> tu dung chu
 */
import { direct } from "./director";
import { findKeyPhrases, thinPhrases } from "./keywords";
import { analyzeAgent, extractAudio, probe, type Probe } from "./media";
import { PersonSegmenter } from "./segment";
import { transcribe, type GpuInfo, type ModelChoice, type TranscribeEvent } from "./transcribe";
import type { Project, StyleId } from "./types";

export type StepId = "probe" | "audio" | "listen" | "agent" | "direct";

export const STEPS: { id: StepId; label: string }[] = [
  { id: "probe", label: "Đọc video" },
  { id: "audio", label: "Tách âm thanh" },
  { id: "listen", label: "Nghe lời thoại" },
  { id: "agent", label: "Dò người trong khung" },
  { id: "direct", label: "Tự dựng chữ & hiệu ứng" },
];

export type AnalyzeProgress = { step: StepId; p: number; note?: string };

export const fileKey = (f: File) => `${f.name}|${f.size}|${f.lastModified}`;

export async function analyze(
  file: File,
  opts: { model: ModelChoice; gpu: GpuInfo; style: StyleId },
  onProgress: (p: AnalyzeProgress) => void,
  signal: AbortSignal,
): Promise<{ project: Project; probe: Probe; segmenter: PersonSegmenter; pcm: Float32Array }> {
  const check = () => {
    if (signal.aborted) throw new DOMException("Đã huỷ", "AbortError");
  };

  onProgress({ step: "probe", p: 0 });
  const pr = await probe(file);
  onProgress({ step: "probe", p: 1, note: `${pr.width}×${pr.height} · ${pr.fps} fps · ${pr.duration.toFixed(1)} s` });
  check();

  let pcm: Float32Array = new Float32Array(0);
  let energy: number[] = [];
  if (pr.audio) {
    const a = await extractAudio(pr.audio, pr.duration, (p) => onProgress({ step: "audio", p }));
    pcm = a.pcm;
    energy = a.energy;
  }
  onProgress({ step: "audio", p: 1, note: pr.audio ? undefined : "Video không có tiếng" });
  check();

  // Nghe loi va do nguoi chay song song: Whisper o worker, MediaPipe o trang.
  let listen: Promise<Project["words"]> = Promise.resolve([]);
  let cancelListen = () => {};
  if (pcm.length) {
    onProgress({ step: "listen", p: 0, note: "Đang tải model…" });
    const job = transcribe(pcm, energy, opts.model, opts.gpu, (e: TranscribeEvent) => {
      if (e.type === "download") {
        onProgress({
          step: "listen",
          p: Math.min(0.95, e.loaded / e.total) * 0.5,
          note: `Tải model lần đầu: ${(e.loaded / 1e6).toFixed(0)} / ${(e.total / 1e6).toFixed(0)} MB`,
        });
      } else if (e.text === "listen") {
        onProgress({ step: "listen", p: 0.55, note: "Đang nghe…" });
      }
    });
    listen = job.promise;
    cancelListen = job.cancel;
  }
  const onAbort = () => cancelListen();
  signal.addEventListener("abort", onAbort);

  try {
    const segmenter = await PersonSegmenter.create();
    await segmenter.ensureImage();
    const agent = await analyzeAgent(pr, segmenter, (p) => onProgress({ step: "agent", p }));
    const seen = agent.filter((a) => a.found).length;
    onProgress({
      step: "agent",
      p: 1,
      note: seen ? `Thấy người ở ${Math.round((seen / Math.max(1, agent.length)) * 100)}% thời lượng` : "Không thấy người — chữ sẽ để lớp trước",
    });
    check();

    const words = await listen;
    onProgress({ step: "listen", p: 1, note: `${words.length} từ` });
    check();

    onProgress({ step: "direct", p: 0 });
    const input = { duration: pr.duration, words, agent, energy, style: opts.style };
    const items = direct(thinPhrases(findKeyPhrases(words)), input);
    onProgress({ step: "direct", p: 1, note: `${items.length} chữ 3D` });

    const project: Project = {
      version: 1,
      fileKey: fileKey(file),
      fileName: file.name,
      duration: pr.duration,
      width: pr.width,
      height: pr.height,
      fps: pr.fps,
      words,
      agent,
      energy,
      items,
      style: opts.style,
      feather: 3,
      shadow: 0.6,
    };
    return { project, probe: pr, segmenter, pcm };
  } finally {
    signal.removeEventListener("abort", onAbort);
  }
}
