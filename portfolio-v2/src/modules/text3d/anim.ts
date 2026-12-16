/**
 * Tinh trang thai tung chu cai cua mot muc chu tai thoi diem t.
 * Ham thuan: cung (item, t) luon ra cung ket qua -> xem truoc va xuat file
 * giong nhau tung khung, tua toi lui thoai mai.
 *
 * Don vi: 1 = chieu cao mot dong chu. Goc: radian.
 */
import type { AnimInId, AnimOutId, TextItem } from "./types";

export type Xf = {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  s: number;
  o: number;
  /** he so do day khoi (hieu ung extrude) */
  d: number;
  /** chu so dang hien khi dem (count); null = giu chu goc */
  digit: number | null;
};

export type GlyphInfo = { ch: string; digit: number | null };

export type ItemState = { visible: boolean; group: Xf; glyphs: Xf[] };

const DEG = Math.PI / 180;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeIn = (t: number) => t * t * t;
const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const easeOutBack = (t: number, k = 1.7) => 1 + (k + 1) * Math.pow(t - 1, 3) + k * Math.pow(t - 1, 2);

const base = (): Xf => ({ x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1, o: 1, d: 1, digit: null });

/** So gia ngau nhien on dinh theo chi so (de scatter giong nhau moi lan xem) */
const rnd = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** tien do cua chu cai i trong n khi chay lech nhau (stagger 0..1) */
function staggered(p: number, i: number, n: number, stagger: number) {
  if (n <= 1) return clamp01(p);
  const delay = (i / (n - 1)) * stagger;
  return clamp01((p - delay) / Math.max(1e-3, 1 - stagger));
}

function applyIn(id: AnimInId, p: number, g: Xf[], group: Xf, info: GlyphInfo[], tin: number) {
  const n = g.length;
  switch (id) {
    case "rise":
      g.forEach((x, i) => {
        const q = staggered(p, i, n, 0.45);
        const e = easeOut(q);
        x.y += -0.7 * (1 - e);
        x.rx += (1 - e) * 70 * DEG;
        x.o *= clamp01(q * 2.2);
      });
      break;
    case "slam": {
      const e = easeOutBack(clamp01(p), 2.4);
      group.s *= 2.6 - 1.6 * e;
      group.z += (1 - clamp01(p)) * 1.5;
      group.o *= clamp01(p * 5);
      if (p >= 1) {
        const k = tin - 0;
        group.rz += Math.sin(k * 42) * 0.035 * Math.exp(-k * 6);
      }
      break;
    }
    case "count": {
      const e = easeOutBack(clamp01(p * 1.4), 1.4);
      group.s *= 0.78 + 0.22 * e;
      group.o *= clamp01(p * 4);
      g.forEach((x, i) => {
        const d = info[i].digit;
        if (d !== null) {
          // cuon so: cang gan cuoi cang cham, dung dung so that
          if (p < 0.9) {
            const spins = Math.floor((1 - easeOut(p / 0.9)) * 24 + i * 3);
            x.digit = (d + spins) % 10;
            x.y += Math.sin(p * 60 + i) * 0.03;
          }
        } else {
          x.o *= clamp01((p - 0.45) * 3);
          x.y += (1 - easeOut(clamp01((p - 0.45) * 2))) * -0.3;
        }
      });
      break;
    }
    case "flip":
      g.forEach((x, i) => {
        const q = staggered(p, i, n, 0.5);
        const e = easeOutBack(q, 1.2);
        x.ry += (1 - e) * -105 * DEG;
        x.o *= clamp01(q * 2.5);
      });
      break;
    case "extrude": {
      const e = easeOut(clamp01(p));
      group.z += -(1 - e) * 2.2;
      group.o *= clamp01(p * 3);
      g.forEach((x, i) => {
        const q = staggered(p, i, n, 0.35);
        x.d = 0.04 + 0.96 * easeOut(q);
        x.z += -(1 - easeOut(q)) * 0.8;
      });
      break;
    }
    case "cascade":
      g.forEach((x, i) => {
        const q = staggered(p, i, n, 0.6);
        const e = easeOutBack(q, 2);
        x.y += 1.4 * (1 - e);
        x.rz += (1 - easeOut(q)) * (i % 2 ? 25 : -25) * DEG;
        x.o *= clamp01(q * 3);
      });
      break;
    case "zoom": {
      const e = easeOutExpo(clamp01(p));
      group.z += (1 - e) * 7.5;
      group.ry += (1 - e) * -28 * DEG;
      group.o *= clamp01(p * 2.2);
      break;
    }
    case "type":
      g.forEach((x, i) => {
        const q = staggered(p, i, n, 0.92);
        x.o *= q > 0 ? 1 : 0;
        x.s *= q > 0 ? 1 + 0.45 * (1 - easeOut(q)) : 0.001;
        x.y += q > 0 ? 0.12 * (1 - easeOut(q)) : 0;
      });
      break;
  }
}

function applyOut(id: AnimOutId, p: number, g: Xf[], group: Xf) {
  const n = g.length;
  switch (id) {
    case "flyback": {
      const e = easeIn(p);
      group.z -= 5 * e;
      group.ry += 22 * DEG * e;
      group.o *= 1 - easeIn(clamp01(p * 1.2));
      break;
    }
    case "drop":
      g.forEach((x, i) => {
        const q = staggered(p, i, n, 0.4);
        x.y -= 1.8 * q * q;
        x.rz += q * (i % 2 ? 40 : -40) * DEG;
        x.o *= 1 - q;
      });
      break;
    case "scatter":
      g.forEach((x, i) => {
        const e = easeOut(p);
        x.x += (rnd(i, 1) - 0.5) * 4 * e;
        x.y += (rnd(i, 2) - 0.3) * 3 * e;
        x.z += (rnd(i, 3) - 0.2) * 5 * e;
        x.rx += (rnd(i, 4) - 0.5) * 6 * e;
        x.ry += (rnd(i, 5) - 0.5) * 6 * e;
        x.o *= 1 - easeIn(p);
      });
      break;
    case "swipe":
      g.forEach((x, i) => {
        const q = staggered(p, i, n, 0.3);
        x.x -= 3 * easeIn(q);
        x.o *= 1 - q;
      });
      break;
    case "spin":
      g.forEach((x, i) => {
        const q = staggered(p, i, n, 0.4);
        x.ry += easeIn(q) * 110 * DEG;
        x.o *= 1 - easeIn(q);
      });
      break;
    case "pop": {
      const k = 1 + 0.18 * Math.sin(Math.min(1, p * 2) * Math.PI);
      group.s *= p < 0.5 ? k : k * (1 - easeIn((p - 0.5) * 2));
      group.o *= 1 - easeIn(p);
      break;
    }
  }
}

export function evalItem(item: TextItem, t: number, info: GlyphInfo[]): ItemState {
  const group = base();
  const glyphs = info.map(() => base());
  if (t < item.start || t > item.end) return { visible: false, group, glyphs };

  const tin = t - item.start;
  const pIn = clamp01(tin / Math.max(0.05, item.inDur));
  applyIn(item.animIn, pIn, glyphs, group, info, tin - item.inDur);

  const tout = item.end - t;
  const pOut = clamp01((item.outDur - tout) / Math.max(0.05, item.outDur));
  if (pOut > 0) applyOut(item.animOut, pOut, glyphs, group);

  if (item.idle) {
    // "tho" nhe khi dung yen: lac, nhun, day cham — chu khong bao gio dung chet
    const h = Math.max(0, tin - item.inDur);
    const ramp = clamp01(h / 0.6);
    group.ry += Math.sin(h * 1.1) * 4 * DEG * ramp;
    group.y += Math.sin(h * 1.7) * 0.025 * ramp;
    group.s *= 1 + 0.035 * clamp01(h / 3);
  }
  return { visible: group.o > 0.002, group, glyphs };
}

export const ANIM_IN_LABEL: Record<AnimInId, string> = {
  rise: "Trồi lên từng chữ",
  slam: "Đập vào (nhấn mạnh)",
  count: "Đếm số",
  flip: "Lật 3D từng chữ",
  extrude: "Mọc khối",
  cascade: "Rơi nảy từng chữ",
  zoom: "Bay xuyên camera",
  type: "Gõ chữ",
};

export const ANIM_OUT_LABEL: Record<AnimOutId, string> = {
  flyback: "Bay ra xa",
  drop: "Rơi xuống",
  scatter: "Vỡ tung",
  swipe: "Lướt ngang",
  spin: "Xoay biến mất",
  pop: "Bật tắt",
};
