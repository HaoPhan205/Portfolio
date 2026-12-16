/**
 * Tach nguoi khoi nen bang MediaPipe Image Segmenter (selfie multiclass).
 * Chay GPU trong trinh duyet, ~5-15 ms moi khung o 512 px.
 *
 * Model tra ve xac suat tung lop (nen, toc, da, quan ao...). Nguoi = 1 - nen.
 */
import { FaceDetector, FilesetResolver, ImageSegmenter } from "@mediapipe/tasks-vision";
import type { AgentSample } from "./types";

const WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/wasm";
const MODEL =
  "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite";

const FACE_MODEL =
  "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/latest/blaze_face_short_range.tflite";

type Source = HTMLCanvasElement | OffscreenCanvas | HTMLVideoElement | ImageBitmap;

export class PersonSegmenter {
  private mode: "IMAGE" | "VIDEO" = "IMAGE";
  private lastTs = 0;
  /** lam min theo thoi gian khi xem truoc, giam nhap nhay vien */
  private prev: Float32Array | null = null;

  private face: FaceDetector | null = null;
  private facePromise: Promise<FaceDetector | null> | null = null;

  private constructor(
    private seg: ImageSegmenter,
    private files: Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>>,
  ) {}

  static async create(): Promise<PersonSegmenter> {
    const files = await FilesetResolver.forVisionTasks(WASM);
    const make = (delegate: "GPU" | "CPU") =>
      ImageSegmenter.createFromOptions(files, {
        baseOptions: { modelAssetPath: MODEL, delegate },
        runningMode: "IMAGE",
        outputCategoryMask: false,
        outputConfidenceMasks: true,
      });
    try {
      return new PersonSegmenter(await make("GPU"), files);
    } catch {
      return new PersonSegmenter(await make("CPU"), files);
    }
  }

  /** Nap bo do mat (chi can khi phan tich). Loi thi bo qua, van co khung nguoi. */
  async loadFace() {
    if (!this.facePromise) {
      this.facePromise = FaceDetector.createFromOptions(this.files, {
        baseOptions: { modelAssetPath: FACE_MODEL, delegate: "GPU" },
        runningMode: "IMAGE",
        minDetectionConfidence: 0.5,
      })
        .then((f) => (this.face = f))
        .catch(() => null);
    }
    return this.facePromise;
  }

  /** Mat lon nhat trong anh, toa do 0..1 */
  detectFace(img: Source, w: number, h: number): { x: number; top: number; bottom: number } | null {
    if (!this.face) return null;
    try {
      const res = this.face.detect(img as never);
      let best: { x: number; top: number; bottom: number; area: number } | null = null;
      for (const d of res.detections) {
        const b = d.boundingBox;
        if (!b) continue;
        const area = b.width * b.height;
        if (!best || area > best.area) {
          best = { x: (b.originX + b.width / 2) / w, top: b.originY / h, bottom: (b.originY + b.height) / h, area };
        }
      }
      return best ? { x: best.x, top: best.top, bottom: best.bottom } : null;
    } catch {
      return null;
    }
  }

  private async setMode(mode: "IMAGE" | "VIDEO") {
    if (this.mode === mode) return;
    await this.seg.setOptions({ runningMode: mode });
    this.mode = mode;
  }

  private read(res: ReturnType<ImageSegmenter["segment"]>) {
    const masks = res.confidenceMasks;
    if (!masks?.length) {
      res.close();
      return { data: new Float32Array(1), w: 1, h: 1 };
    }
    const bg = masks[0];
    const w = bg.width;
    const h = bg.height;
    const src = bg.getAsFloat32Array();
    const data = new Float32Array(src.length);
    for (let i = 0; i < src.length; i++) data[i] = 1 - src[i];
    res.close();
    return { data, w, h };
  }

  /** Anh tinh (phan tich, xuat file): moi khung doc lap. */
  segmentImage(img: Source) {
    if (this.mode !== "IMAGE") {
      // doi che do la async; phan tich/xuat luon goi ensureImage truoc
      throw new Error("segmenter dang o che do VIDEO");
    }
    return this.read(this.seg.segment(img as never));
  }

  async ensureImage() {
    await this.setMode("IMAGE");
    this.prev = null;
  }

  async ensureVideo() {
    await this.setMode("VIDEO");
  }

  /** Xem truoc: dung che do VIDEO (co theo doi giua cac khung), lam min nhe. */
  segmentLive(img: Source, smooth = 0.35) {
    const ts = Math.max(this.lastTs + 1, performance.now());
    this.lastTs = ts;
    const r = this.read(this.seg.segmentForVideo(img as never, ts));
    if (this.prev && this.prev.length === r.data.length && smooth > 0) {
      const p = this.prev;
      for (let i = 0; i < r.data.length; i++) r.data[i] = r.data[i] * (1 - smooth) + p[i] * smooth;
    }
    this.prev = r.data;
    return r;
  }

  /** Khung bao nguoi + vi tri dau, toa do 0..1. */
  measure(data: Float32Array, w: number, h: number): Omit<AgentSample, "t"> {
    let top = -1;
    let bottom = -1;
    let left = w;
    let right = -1;
    let count = 0;
    let headSum = 0;
    let headN = 0;
    for (let y = 0; y < h; y++) {
      let rowHit = 0;
      for (let x = 0; x < w; x++) {
        if (data[y * w + x] > 0.5) {
          rowHit++;
          if (x < left) left = x;
          if (x > right) right = x;
        }
      }
      if (rowHit > Math.max(2, w * 0.01)) {
        if (top < 0) top = y;
        bottom = y;
        count += rowHit;
      }
    }
    if (top < 0 || count < w * h * 0.01) {
      return { found: false, top: 0, bottom: 0, left: 0, right: 0, headX: 0.5, area: 0 };
    }
    // tam ngang cua 8% chieu cao nguoi tinh tu dinh dau
    const headRows = Math.max(2, Math.round((bottom - top) * 0.08));
    for (let y = top; y < Math.min(h, top + headRows); y++) {
      for (let x = 0; x < w; x++) {
        if (data[y * w + x] > 0.5) {
          headSum += x;
          headN++;
        }
      }
    }
    return {
      found: true,
      top: top / h,
      bottom: (bottom + 1) / h,
      left: left / w,
      right: (right + 1) / w,
      headX: headN ? headSum / headN / w : (left + right) / 2 / w,
      area: count / (w * h),
    };
  }

  close() {
    this.seg.close();
    this.face?.close();
  }
}

/** Ghi xac suat vao kenh alpha cua mot canvas nho, dung lam mat na cat nguoi. */
export function maskToCanvas(
  data: Float32Array,
  w: number,
  h: number,
  canvas: HTMLCanvasElement | OffscreenCanvas,
) {
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext("2d") as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
  const img = ctx.createImageData(w, h);
  const px = img.data;
  for (let i = 0; i < data.length; i++) {
    // ham smoothstep: vien gon hon, bo nhieu xac suat thap
    const v = Math.min(1, Math.max(0, (data[i] - 0.25) / 0.5));
    const a = v * v * (3 - 2 * v);
    px[i * 4] = 255;
    px[i * 4 + 1] = 255;
    px[i * 4 + 2] = 255;
    px[i * 4 + 3] = Math.round(a * 255);
  }
  ctx.putImageData(img, 0, 0);
}
