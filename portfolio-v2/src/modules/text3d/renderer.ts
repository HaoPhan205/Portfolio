/**
 * Ve chu 3D (three.js) thanh mot lop nen trong suot, tung chu cai la mot
 * khoi rieng de animation tung chu (rise, flip, cascade, scatter...).
 *
 * Cung mot class dung cho xem truoc (canvas nho) va xuat file (4K).
 */
import * as THREE from "three";
import { FontLoader, type Font } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { evalItem, type GlyphInfo } from "./anim";
import { agentAt } from "./director";
import { FONTS, getMaterial, type FontId, type MaterialId } from "./presets";
import type { AgentSample, Layer, TextItem } from "./types";

/** Ky tu font khong co: ve bang chu khac thu nho, nang len (vd ² = "2" nho) */
const SUBST: Record<string, { ch: string; s: number; dy: number }> = {
  "²": { ch: "2", s: 0.55, dy: 0.42 },
  "³": { ch: "3", s: 0.55, dy: 0.42 },
};

const FOV = 30;
const CAM_Z = 10;
const LINE_H = 1.22;

type GlyphGeo = { geo: THREE.BufferGeometry; cx: number; adv: number };

type Built = {
  key: string;
  outer: THREE.Group;
  inner: THREE.Group;
  meshes: (THREE.Mesh | null)[];
  base: THREE.Vector3[];
  info: GlyphInfo[];
  geos: (GlyphGeo | null)[];
  width: number;
  height: number;
  font: FontId;
};

const fontCache = new Map<FontId, Promise<Font>>();
export function loadFont(id: FontId): Promise<Font> {
  let p = fontCache.get(id);
  if (!p) {
    const spec = FONTS.find((f) => f.id === id) ?? FONTS[0];
    p = new FontLoader().loadAsync(spec.url);
    fontCache.set(id, p);
  }
  return p;
}

export class TextRenderer {
  readonly canvas: HTMLCanvasElement;
  private gl: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(FOV, 9 / 16, 0.1, 100);
  private pmrem: THREE.PMREMGenerator;
  private env: THREE.Texture;
  private fonts = new Map<FontId, Font>();
  private glyphs = new Map<string, GlyphGeo | null>();
  private built = new Map<string, Built>();
  private w = 1;
  private h = 1;

  constructor() {
    this.canvas = document.createElement("canvas");
    this.gl = new THREE.WebGLRenderer({
      canvas: this.canvas,
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
      preserveDrawingBuffer: true,
    });
    this.gl.setPixelRatio(1);
    this.gl.setClearColor(0x000000, 0);
    this.gl.toneMapping = THREE.ACESFilmicToneMapping;
    this.gl.toneMappingExposure = 1.05;
    this.pmrem = new THREE.PMREMGenerator(this.gl);
    this.env = this.pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.env;

    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(3, 4, 6);
    const rim = new THREE.DirectionalLight(0xcfe8ff, 1.3);
    rim.position.set(-4, 2, -3);
    const fill = new THREE.AmbientLight(0xffffff, 0.25);
    this.scene.add(key, rim, fill);
    this.camera.position.set(0, 0, CAM_Z);
  }

  setSize(w: number, h: number) {
    if (w === this.w && h === this.h) return;
    this.w = w;
    this.h = h;
    this.gl.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /** Nap truoc font cho moi muc (goi truoc khi render). */
  async prepare(items: TextItem[]) {
    const ids = new Set(items.map((i) => i.font));
    for (const id of ids) if (!this.fonts.has(id)) this.fonts.set(id, await loadFont(id));
  }

  private glyph(fontId: FontId, ch: string): GlyphGeo | null {
    const k = `${fontId}|${ch}`;
    if (this.glyphs.has(k)) return this.glyphs.get(k) ?? null;
    const sub = SUBST[ch];
    if (sub) {
      const g = this.glyph(fontId, sub.ch);
      if (!g) return null;
      const geo = g.geo.clone();
      geo.scale(sub.s, sub.s, 1);
      geo.translate(0, sub.dy, 0);
      const out = { geo, cx: g.cx * sub.s, adv: g.adv * sub.s + 0.04 };
      this.glyphs.set(k, out);
      return out;
    }
    const font = this.fonts.get(fontId);
    if (!font) return null;
    const data = (font as unknown as { data: { resolution: number; glyphs: Record<string, { ha: number }> } }).data;
    const g = data.glyphs[ch] ?? data.glyphs[ch.toUpperCase()];
    const adv = g ? g.ha / data.resolution : 0.5;
    if (ch.trim() === "" || !g) {
      this.glyphs.set(k, ch.trim() === "" ? { geo: new THREE.BufferGeometry(), cx: adv / 2, adv } : null);
      return this.glyphs.get(k) ?? null;
    }
    const geo = new TextGeometry(ch, {
      font,
      size: 1,
      depth: 1,
      curveSegments: 8,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.028,
      bevelSegments: 3,
    });
    geo.computeBoundingBox();
    const bb = geo.boundingBox!;
    const cx = (bb.min.x + bb.max.x) / 2;
    // tam xoay o giua chu cai, giua be day; y giu theo duong chan chu roi ha 0.36
    geo.translate(-cx, -0.36, -0.5);
    const out = { geo, cx, adv };
    this.glyphs.set(k, out);
    return out;
  }

  private build(item: TextItem): Built {
    const key = `${item.text}|${item.font}|${item.material}`;
    const old = this.built.get(item.id);
    if (old && old.key === key) return old;
    if (old) this.dispose(old);

    const spec = getMaterial(item.material as MaterialId);
    const outer = new THREE.Group();
    const inner = new THREE.Group();
    outer.add(inner);

    const lines = item.text.split("\n");
    const meshes: (THREE.Mesh | null)[] = [];
    const base: THREE.Vector3[] = [];
    const info: GlyphInfo[] = [];
    const geos: (GlyphGeo | null)[] = [];
    let width = 0;
    const lineWidths = lines.map((line) => {
      let w = 0;
      for (const ch of [...line]) w += this.glyph(item.font, ch)?.adv ?? 0.5;
      width = Math.max(width, w);
      return w;
    });
    const height = lines.length * LINE_H - (LINE_H - 1);

    lines.forEach((line, li) => {
      let pen = -lineWidths[li] / 2;
      const y = height / 2 - 0.5 - li * LINE_H;
      for (const ch of [...line]) {
        const g = this.glyph(item.font, ch);
        const adv = g?.adv ?? 0.5;
        if (!g || ch.trim() === "") {
          pen += adv;
          continue;
        }
        const face = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(spec.color),
          metalness: spec.metalness,
          roughness: spec.roughness,
          clearcoat: spec.clearcoat,
          clearcoatRoughness: 0.06,
          transmission: spec.transmission,
          ior: spec.ior,
          thickness: spec.transmission > 0 ? 0.4 : 0,
          envMapIntensity: spec.envIntensity,
          transparent: true,
        });
        const side = face.clone();
        side.color = new THREE.Color(spec.sideColor ?? spec.color);
        side.roughness = Math.min(1, spec.roughness + 0.12);
        const mesh = new THREE.Mesh(g.geo, [face, side]);
        const p = new THREE.Vector3(pen + g.cx, y, 0);
        mesh.position.copy(p);
        inner.add(mesh);
        meshes.push(mesh);
        base.push(p);
        geos.push(g);
        info.push({ ch, digit: /^\d$/.test(ch) ? Number(ch) : null });
        pen += adv;
      }
    });

    const b: Built = { key, outer, inner, meshes, base, info, geos, width: Math.max(width, 0.5), height, font: item.font };
    this.built.set(item.id, b);
    this.scene.add(outer);
    return b;
  }

  private dispose(b: Built) {
    this.scene.remove(b.outer);
    for (const m of b.meshes) {
      if (!m) continue;
      for (const mat of m.material as THREE.Material[]) mat.dispose();
    }
  }

  /** Bo cac muc da bi xoa khoi danh sach. */
  sync(items: TextItem[]) {
    const ids = new Set(items.map((i) => i.id));
    for (const [id, b] of this.built) {
      if (!ids.has(id)) {
        this.dispose(b);
        this.built.delete(id);
      }
    }
  }

  /**
   * Ve mot lop (sau lung hoac truoc mat) tai thoi diem t.
   * Tra ve true neu co it nhat mot chu hien.
   */
  render(items: TextItem[], t: number, layer: Layer, agent: AgentSample[]): boolean {
    const visH = 2 * Math.tan((FOV * Math.PI) / 360) * CAM_Z;
    const visW = visH * (this.w / this.h);
    let any = false;

    for (const b of this.built.values()) b.outer.visible = false;

    for (const item of items) {
      if (item.layer !== layer || t < item.start || t > item.end) continue;
      if (!this.fonts.has(item.font)) continue;
      const b = this.build(item);
      const st = evalItem(item, t, b.info);
      if (!st.visible) continue;
      any = true;

      // bam theo nguoi: ti le + dich chuyen so voi luc chu xuat hien
      let fs = 1;
      let dx = 0;
      let dy = 0;
      if (item.follow > 0 && agent.length) {
        const a0 = agentAt(agent, item.start + Math.min(0.3, item.inDur));
        const a1 = agentAt(agent, t);
        if (a0.found && a1.found && a0.h > 0.05) {
          fs = 1 + (a1.h / a0.h - 1) * item.follow;
          dx = (a1.headX - a0.headX) * item.follow;
          dy = (a1.top - a0.top) * item.follow;
        }
      }

      const fit = Math.min((item.size * visW) / b.width, (0.34 * visH) / b.height) * fs;
      b.outer.visible = true;
      b.outer.position.set((item.x + dx - 0.5) * visW, (0.5 - item.y - dy) * visH, 0);
      b.outer.rotation.set((item.rotX * Math.PI) / 180, (item.rotY * Math.PI) / 180, (item.rotZ * Math.PI) / 180);
      b.outer.scale.setScalar(fit);

      const g = st.group;
      b.inner.position.set(g.x, g.y, g.z);
      b.inner.rotation.set(g.rx, g.ry, g.rz);
      b.inner.scale.setScalar(Math.max(1e-4, g.s));

      b.meshes.forEach((m, i) => {
        if (!m) return;
        const x = st.glyphs[i];
        const p = b.base[i];
        m.position.set(p.x + x.x, p.y + x.y, p.z + x.z);
        m.rotation.set(x.rx, x.ry, x.rz);
        const s = Math.max(1e-4, x.s);
        m.scale.set(s, s, s * item.depth * x.d);
        const o = Math.max(0, Math.min(1, x.o * g.o));
        m.visible = o > 0.002;
        for (const mat of m.material as THREE.MeshPhysicalMaterial[]) mat.opacity = o;
        // dem so: doi hinh chu so tam thoi
        if (b.info[i].digit !== null) {
          const want = x.digit === null ? b.geos[i] : this.glyph(b.font, String(x.digit));
          if (want && m.geometry !== want.geo) m.geometry = want.geo;
        }
      });
    }

    if (!any) return false;
    this.gl.render(this.scene, this.camera);
    return true;
  }

  destroy() {
    for (const b of this.built.values()) this.dispose(b);
    this.built.clear();
    for (const g of this.glyphs.values()) g?.geo.dispose();
    this.glyphs.clear();
    this.env.dispose();
    this.pmrem.dispose();
    this.gl.dispose();
  }
}
