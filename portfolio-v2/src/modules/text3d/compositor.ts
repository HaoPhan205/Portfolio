/**
 * Ghep mot khung hinh: video -> chu sau lung -> nguoi (da tach nen) -> chu truoc mat.
 * Dung chung cho xem truoc va xuat MP4 / Final Cut de ket qua giong het nhau.
 */
import { agentAt, punchAt } from "./director";
import { maskToCanvas } from "./segment";
import type { TextRenderer } from "./renderer";
import type { AgentSample, Layer, TextItem } from "./types";

export type Mask = { data: Float32Array; w: number; h: number };
export type DrawFrame = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

export type ComposeOpts = {
  items: TextItem[];
  agent: AgentSample[];
  feather: number;
  shadow: number;
  /** tat cu day camera (lop xuat cho Final Cut khong co) */
  noPunch?: boolean;
};

function canvas2d(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext("2d", { willReadFrequently: false })! };
}

export class Compositor {
  readonly out: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private person: HTMLCanvasElement;
  private pctx: CanvasRenderingContext2D;
  private rawMask = document.createElement("canvas");
  private softMask: HTMLCanvasElement;
  private sctx: CanvasRenderingContext2D;

  constructor(
    private renderer: TextRenderer,
    public w: number,
    public h: number,
  ) {
    const o = canvas2d(w, h);
    this.out = o.c;
    this.ctx = o.ctx;
    const p = canvas2d(w, h);
    this.person = p.c;
    this.pctx = p.ctx;
    const s = canvas2d(2, 2);
    this.softMask = s.c;
    this.sctx = s.ctx;
    renderer.setSize(w, h);
  }

  resize(w: number, h: number) {
    if (w === this.w && h === this.h) return;
    this.w = this.out.width = this.person.width = w;
    this.h = this.out.height = this.person.height = h;
    this.renderer.setSize(w, h);
  }

  /** Ma tran cu day camera quanh dau nguoi. */
  private punch(opts: ComposeOpts, t: number): DOMMatrix {
    const m = new DOMMatrix();
    if (opts.noPunch) return m;
    const s = punchAt(opts.items, t);
    if (s <= 1.0001) return m;
    const a = agentAt(opts.agent, t);
    const cx = (a.face ? a.face.x : a.found ? a.headX : 0.5) * this.w;
    const cy = (a.face ? (a.face.top + a.face.bottom) / 2 : a.found ? a.top + a.h * 0.18 : 0.42) * this.h;
    return m.translate(cx, cy).scale(s).translate(-cx, -cy);
  }

  private prepareMask(mask: Mask, feather: number) {
    maskToCanvas(mask.data, mask.w, mask.h, this.rawMask);
    if (this.softMask.width !== mask.w || this.softMask.height !== mask.h) {
      this.softMask.width = mask.w;
      this.softMask.height = mask.h;
    }
    this.sctx.clearRect(0, 0, mask.w, mask.h);
    // lam mem o do phan giai nho (re hon nhieu so voi blur canvas 4K)
    const px = (feather * mask.h) / 1920;
    this.sctx.filter = px > 0.05 ? `blur(${px.toFixed(2)}px)` : "none";
    this.sctx.drawImage(this.rawMask, 0, 0);
    this.sctx.filter = "none";
  }

  private drawText(layer: Layer, t: number, opts: ComposeOpts, ctx: CanvasRenderingContext2D, shadowK: number) {
    const drew = this.renderer.render(opts.items, t, layer, opts.agent);
    if (!drew) return false;
    ctx.save();
    if (opts.shadow > 0 && shadowK > 0) {
      const k = (this.h / 1920) * opts.shadow * shadowK;
      ctx.shadowColor = `rgba(0,0,0,${(0.5 * Math.min(1, opts.shadow * shadowK)).toFixed(3)})`;
      ctx.shadowBlur = 28 * k;
      ctx.shadowOffsetY = 10 * k;
    }
    ctx.drawImage(this.renderer.canvas, 0, 0, this.w, this.h);
    ctx.restore();
    return true;
  }

  /** Ghep day du (xem truoc, MP4). */
  compose(drawFrame: DrawFrame, t: number, mask: Mask | null, opts: ComposeOpts) {
    const { ctx, w, h } = this;
    const T = this.punch(opts, t);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.setTransform(T);
    drawFrame(ctx, w, h);
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    const behind = this.drawText("behind", t, opts, ctx, 0.55);
    if (behind && mask) {
      this.cutout(drawFrame, mask, opts.feather, T);
      ctx.drawImage(this.person, 0, 0);
    }
    this.drawText("front", t, opts, ctx, 1);
    return this.out;
  }

  private cutout(drawFrame: DrawFrame, mask: Mask, feather: number, T: DOMMatrix) {
    const { pctx, w, h } = this;
    this.prepareMask(mask, feather);
    pctx.setTransform(1, 0, 0, 1, 0, 0);
    pctx.globalCompositeOperation = "source-over";
    pctx.clearRect(0, 0, w, h);
    pctx.setTransform(T);
    drawFrame(pctx, w, h);
    pctx.globalCompositeOperation = "destination-in";
    pctx.imageSmoothingQuality = "high";
    pctx.drawImage(this.softMask, 0, 0, w, h);
    pctx.globalCompositeOperation = "source-over";
    pctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  /** Lop rieng cho Final Cut: chi chu cua mot lop, nen trong suot. */
  textLayer(layer: Layer, t: number, opts: ComposeOpts) {
    const { ctx, w, h } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    this.drawText(layer, t, opts, ctx, layer === "front" ? 1 : 0.55);
    return this.out;
  }

  /** Lop rieng cho Final Cut: nguoi da tach nen, nen trong suot. */
  personLayer(drawFrame: DrawFrame, mask: Mask, feather: number) {
    this.cutout(drawFrame, mask, feather, new DOMMatrix());
    const { ctx, w, h } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(this.person, 0, 0);
    return this.out;
  }
}
