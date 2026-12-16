/**
 * "Dao dien" tu dong: tu cum tu khoa + am luong + vi tri nguoi -> danh sach
 * chu 3D da chon san hieu ung vao/ra, thoi diem, lop truoc/sau, vi tri, chat lieu.
 *
 * Nguyen tac cho ra cam giac "trendy" cua reel bat dong san:
 *  - Chu xuat hien SOM hon loi noi ~0.1s (mat thay truoc tai nghe), khong tre.
 *  - Ten du an / gia nam SAU lung nguoi, to, dau nguoi che mot phan chu.
 *  - Con so dem len, gia "dap" vao kem cu day camera khi giong nhan manh.
 *  - Khong lap lai cung mot hieu ung hai lan lien tiep.
 *  - Noi nhanh thi hieu ung nhanh; hai chu sat nhau thi chu truoc ra kieu "day".
 */
import type { KeyPhrase } from "./keywords";
import type { MaterialId, FontId } from "./presets";
import {
  ENERGY_STEP,
  type AgentSample,
  type AnimInId,
  type AnimOutId,
  type KeyKind,
  type Layer,
  type StyleId,
  type TextItem,
  type Word,
} from "./types";

export type DirectorInput = {
  duration: number;
  words: Word[];
  agent: AgentSample[];
  energy: number[];
  style: StyleId;
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
let seq = 0;
export const newId = () => `t${Date.now().toString(36)}${(seq++).toString(36)}`;

/* ---------- nguoi trong khung ---------- */

export type AgentBox = {
  found: boolean;
  top: number;
  bottom: number;
  left: number;
  right: number;
  headX: number;
  /** chieu cao nguoi trong khung (co the > phan thay duoc) */
  h: number;
  /** khuon mat trung binh, null neu khong do duoc */
  face: { x: number; top: number; bottom: number } | null;
};

const NO_AGENT: AgentBox = { found: false, top: 0.3, bottom: 1, left: 0.3, right: 0.7, headX: 0.5, h: 0.7, face: null };

function avgFace(list: AgentSample[]) {
  const f = list.map((s) => s.face).filter((x): x is NonNullable<AgentSample["face"]> => !!x);
  if (!f.length) return null;
  const n = f.length;
  return {
    x: f.reduce((a, b) => a + b.x, 0) / n,
    top: f.reduce((a, b) => a + b.top, 0) / n,
    bottom: f.reduce((a, b) => a + b.bottom, 0) / n,
  };
}

/** Trung binh cac mau trong cua so [t-win, t+win], bo mau khong thay nguoi. */
export function agentAt(agent: AgentSample[], t: number, win = 0.35): AgentBox {
  if (!agent.length) return NO_AGENT;
  let n = 0;
  const acc = { top: 0, bottom: 0, left: 0, right: 0, headX: 0 };
  const used: AgentSample[] = [];
  // mau deu nhau theo thoi gian -> tim nhanh bang chia
  const step = agent.length > 1 ? agent[1].t - agent[0].t : 1;
  const i0 = clamp(Math.floor((t - win - agent[0].t) / step), 0, agent.length - 1);
  for (let i = i0; i < agent.length && agent[i].t <= t + win; i++) {
    const s = agent[i];
    if (!s.found || s.t < t - win) continue;
    acc.top += s.top;
    acc.bottom += s.bottom;
    acc.left += s.left;
    acc.right += s.right;
    acc.headX += s.headX;
    used.push(s);
    n++;
  }
  if (!n) {
    // khong co mau gan: lay mau co nguoi gan nhat
    let best: AgentSample | null = null;
    for (const s of agent) if (s.found && (!best || Math.abs(s.t - t) < Math.abs(best.t - t))) best = s;
    if (!best || Math.abs(best.t - t) > 2) return NO_AGENT;
    return { found: true, ...pick(best), h: best.bottom - best.top, face: best.face ?? null };
  }
  const box = {
    top: acc.top / n,
    bottom: acc.bottom / n,
    left: acc.left / n,
    right: acc.right / n,
    headX: acc.headX / n,
  };
  return { found: true, ...box, h: box.bottom - box.top, face: avgFace(used) };
}

const pick = (s: AgentSample) => ({
  top: s.top,
  bottom: s.bottom,
  left: s.left,
  right: s.right,
  headX: s.headX,
});

/* ---------- giong noi ---------- */

function median(a: number[]) {
  const v = a.filter((x) => x > 0.01).sort((x, y) => x - y);
  return v.length ? v[Math.floor(v.length / 2)] : 0.1;
}

/** 0..1: doan nay to hon muc noi trung binh bao nhieu */
export function emphasisOf(energy: number[], start: number, end: number, med = median(energy)) {
  const a = Math.floor(start / ENERGY_STEP);
  const b = Math.max(a + 1, Math.ceil(end / ENERGY_STEP));
  let peak = 0;
  let sum = 0;
  let n = 0;
  for (let i = a; i < b && i < energy.length; i++) {
    sum += energy[i];
    peak = Math.max(peak, energy[i]);
    n++;
  }
  if (!n) return 0;
  const mean = sum / n;
  return clamp(((mean * 0.5 + peak * 0.5) / Math.max(med, 1e-3) - 1.05) / 0.9, 0, 1);
}

/** so tu moi giay quanh thoi diem t */
function tempoAt(words: Word[], t: number) {
  const n = words.filter((w) => w.start > t - 3 && w.start < t + 3).length;
  return n / 6;
}

/* ---------- phong cach ---------- */

const STYLE: Record<StyleId, { font: FontId; mat: Record<KeyKind, MaterialId> }> = {
  luxury: {
    font: "montserrat",
    mat: { price: "gold", name: "chrome", area: "gloss", count: "gloss", location: "chrome", feature: "gloss", custom: "gloss" },
  },
  clean: {
    font: "inter",
    mat: { price: "gloss", name: "gloss", area: "gloss", count: "gloss", location: "gloss", feature: "gloss", custom: "gloss" },
  },
  bold: {
    font: "inter",
    mat: { price: "teal", name: "chrome", area: "teal", count: "gloss", location: "chrome", feature: "gloss", custom: "gloss" },
  },
};

const IN_BY_KIND: Record<KeyKind, AnimInId[]> = {
  price: ["count", "slam", "zoom"],
  area: ["count", "extrude", "rise"],
  count: ["cascade", "rise", "flip"],
  name: ["zoom", "extrude", "rise"],
  location: ["flip", "rise", "type"],
  feature: ["type", "cascade", "rise", "flip"],
  custom: ["rise", "flip", "type"],
};

const OUT_BY_KIND: Record<KeyKind, AnimOutId[]> = {
  price: ["flyback", "pop", "scatter"],
  area: ["drop", "flyback", "spin"],
  count: ["drop", "scatter", "spin"],
  name: ["flyback", "scatter", "spin"],
  location: ["spin", "flyback", "drop"],
  feature: ["scatter", "drop", "swipe"],
  custom: ["flyback", "drop", "spin"],
};

const SIZE: Record<KeyKind, number> = {
  price: 0.84,
  name: 0.92,
  area: 0.7,
  count: 0.66,
  location: 0.8,
  feature: 0.74,
  custom: 0.72,
};

const hasDigit = (s: string) => /\d/.test(s);

/** Bo cuc mot muc theo nguoi trong khung. */
export function placeItem(
  kind: KeyKind,
  text: string,
  box: AgentBox,
  index: number,
  wantBehind: boolean,
): Pick<TextItem, "layer" | "x" | "y" | "size" | "rotX" | "rotY" | "rotZ" | "follow"> {
  const lines = text.split("\n").length;
  let size = SIZE[kind] * (lines > 1 ? 0.78 : 1);
  const side = index % 2 === 0 ? -1 : 1;

  // Sau lung: can khoang trong tren dau du de nua tren cua chu lo ra.
  const headroom = box.found ? box.top : 0;
  if (wantBehind && box.found && headroom > 0.07) {
    const y = clamp(box.top + 0.015, 0.1, 0.5);
    const x = clamp(box.headX, 0.3, 0.7);
    return { layer: "behind", x, y, size: Math.max(size, 0.86), rotX: -4, rotY: 0, rotZ: 0, follow: 0.25 };
  }

  // Lop truoc: duoi cam, khong bao gio de len mat. Mat thap qua thi dua len tren dau.
  const half = 0.035 * lines + 0.015;
  let y: number;
  if (box.face) {
    y = box.face.bottom + 0.03 + half;
    if (y > 0.9) {
      // can mat: duoi cam het cho -> dat tren nen phia tren dau, khong de len toc;
      // dau sat mep tren thi dat sat mep duoi (ngang nguc).
      y = box.top - 0.025 - half > 0.08 ? box.top - 0.025 - half : 0.9;
    }
  } else if (box.found) {
    y = box.h > 0.7 ? 0.76 : box.top + box.h * 0.6;
  } else {
    y = 0.62;
  }
  y = clamp(y, 0.08, 0.9);
  const width = box.found ? box.right - box.left : 0.5;
  let x = 0.5;
  if (box.found && width < 0.55) x = clamp(box.headX + side * 0.1, 0.32, 0.68);
  if (box.found) size = Math.min(size, Math.max(0.56, width * 1.15));
  return { layer: "front", x, y, size, rotX: -6, rotY: side * 9, rotZ: 0, follow: 0.8 };
}

/** Chon hieu ung, tranh lap voi cac muc truoc. */
function chooseIn(kind: KeyKind, text: string, emph: number, recent: AnimInId[]): AnimInId {
  let list = IN_BY_KIND[kind];
  if (!hasDigit(text)) list = list.filter((a) => a !== "count");
  if (kind === "price" && emph > 0.55) list = ["slam", ...list.filter((a) => a !== "slam")];
  return list.find((a) => !recent.includes(a)) ?? list[0] ?? "rise";
}

function chooseOut(kind: KeyKind, tight: boolean, recent: AnimOutId[]): AnimOutId {
  if (tight) return recent[recent.length - 1] === "swipe" ? "pop" : "swipe";
  const list = OUT_BY_KIND[kind];
  return list.find((a) => !recent.includes(a)) ?? list[0];
}

/** Tao danh sach chu tu cum tu khoa. */
export function direct(phrases: KeyPhrase[], input: DirectorInput): TextItem[] {
  const style = STYLE[input.style];
  const med = median(input.energy);
  const items: TextItem[] = [];
  const recentIn: AnimInId[] = [];
  const recentOut: AnimOutId[] = [];
  let lastPunch = -10;
  let behindCount = 0;

  phrases.forEach((p, i) => {
    const next = phrases[i + 1];
    const start = Math.max(0, p.start - 0.1);
    const naturalEnd = Math.max(p.end + 1.0, start + 1.5);
    const limit = next ? Math.max(start + 0.9, next.start - 0.14) : input.duration;
    const end = Math.min(naturalEnd, start + 3.4, limit, input.duration);
    const tight = !!next && next.start - 0.1 - end < 0.3;

    const emph = emphasisOf(input.energy, p.start, p.end, med);
    const tempo = tempoAt(input.words, p.start);
    const letters = p.text.replace(/\s/g, "").length;

    const animIn = chooseIn(p.kind, p.text, emph, recentIn.slice(-2));
    const animOut = chooseOut(p.kind, tight, recentOut.slice(-1));
    recentIn.push(animIn);
    recentOut.push(animOut);

    let inDur = clamp(0.62 - 0.06 * (tempo - 2.5), 0.36, 0.72);
    if (animIn === "slam") inDur = 0.42;
    if (animIn === "type" || animIn === "cascade") inDur = clamp(inDur + letters * 0.022, 0.45, 0.95);
    if (animIn === "count") inDur = clamp(inDur + 0.25, 0.6, 1.0);
    inDur = Math.min(inDur, (end - start) * 0.5);
    const outDur = Math.min(tight ? 0.24 : 0.36, (end - start) * 0.3);

    const box = agentAt(input.agent, (start + end) / 2, 0.6);
    const wantBehind =
      p.kind === "name" || p.kind === "price" || (p.kind === "location" && behindCount % 2 === 0);
    const place = placeItem(p.kind, p.text, box, i, wantBehind);
    if (place.layer === "behind") behindCount++;

    const punch = (animIn === "slam" || emph > 0.7 || (p.kind === "price" && emph > 0.35)) && start - lastPunch > 4;
    if (punch) lastPunch = start;

    items.push({
      id: newId(),
      text: p.text,
      kind: p.kind,
      start,
      end,
      words: [p.from, p.to],
      ...place,
      material: style.mat[p.kind],
      font: style.font,
      depth: animIn === "slam" ? 0.3 : 0.22,
      animIn,
      animOut,
      inDur,
      outDur,
      idle: true,
      punch,
      emphasis: emph,
    });
  });
  return items;
}

/**
 * Chay lai phan "hieu ung" cho danh sach da sua tay: giu chu, thoi gian, lop
 * va vi tri nguoi dung da chinh; chon lai hieu ung vao/ra, nhip, cu day camera.
 */
export function restyle(
  items: TextItem[],
  input: DirectorInput,
  opts: { place?: boolean; look?: boolean; motion?: boolean } = { motion: true },
): TextItem[] {
  const style = STYLE[input.style];
  const med = median(input.energy);
  const sorted = [...items].sort((a, b) => a.start - b.start);
  const recentIn: AnimInId[] = [];
  const recentOut: AnimOutId[] = [];
  let lastPunch = -10;
  return sorted.map((it, i) => {
    const next = sorted[i + 1];
    const tight = !!next && next.start - it.end < 0.3;
    const emph = emphasisOf(input.energy, it.start, it.end, med);
    const animIn = chooseIn(it.kind, it.text, emph, recentIn.slice(-2));
    const animOut = chooseOut(it.kind, tight, recentOut.slice(-1));
    recentIn.push(animIn);
    recentOut.push(animOut);
    const tempo = tempoAt(input.words, it.start);
    const letters = it.text.replace(/\s/g, "").length;
    let inDur = clamp(0.62 - 0.06 * (tempo - 2.5), 0.36, 0.72);
    if (animIn === "slam") inDur = 0.42;
    if (animIn === "type" || animIn === "cascade") inDur = clamp(inDur + letters * 0.022, 0.45, 0.95);
    if (animIn === "count") inDur = clamp(inDur + 0.25, 0.6, 1.0);
    const span = it.end - it.start;
    const punch = (animIn === "slam" || emph > 0.7) && it.start - lastPunch > 4;
    if (punch) lastPunch = it.start;
    const placed = opts.place
      ? placeItem(it.kind, it.text, agentAt(input.agent, (it.start + it.end) / 2, 0.6), i, it.layer === "behind")
      : {};
    const look = opts.place || opts.look;
    const motion = opts.motion !== false
      ? { animIn, animOut, inDur: Math.min(inDur, span * 0.5), outDur: Math.min(tight ? 0.24 : 0.36, span * 0.3), punch }
      : {};
    return {
      ...it,
      ...placed,
      ...motion,
      emphasis: emph,
      material: look ? style.mat[it.kind] : it.material,
      font: look ? style.font : it.font,
    };
  });
}

/** Them mot chu tu cac tu duoc chon trong transcript. */
export function itemFromWords(
  words: Word[],
  from: number,
  to: number,
  input: DirectorInput,
  existing: TextItem[],
): TextItem {
  const text = words
    .slice(from, to + 1)
    .map((w) => w.text.trim())
    .join(" ")
    .replace(/[.,!?;:…"“”]+/g, "")
    .toUpperCase();
  const start = Math.max(0, words[from].start - 0.1);
  const end = Math.min(input.duration, Math.max(words[to].end + 1.0, start + 1.5));
  const kind: KeyKind = hasDigit(text) ? "count" : "custom";
  const box = agentAt(input.agent, (start + end) / 2, 0.6);
  const place = placeItem(kind, text, box, existing.length, false);
  const style = STYLE[input.style];
  const recent = [...existing].sort((a, b) => a.start - b.start).filter((x) => x.start < start).slice(-2);
  const animIn = chooseIn(kind, text, 0, recent.map((r) => r.animIn));
  return {
    id: newId(),
    text,
    kind,
    start,
    end,
    words: [from, to],
    ...place,
    material: style.mat[kind],
    font: style.font,
    depth: 0.22,
    animIn,
    animOut: chooseOut(kind, false, recent.map((r) => r.animOut).slice(-1)),
    inDur: 0.5,
    outDur: 0.34,
    idle: true,
    punch: false,
    emphasis: 0,
  };
}

/** Cu day camera tai thoi diem t: he so phong to (1 = khong). */
export function punchAt(items: TextItem[], t: number): number {
  let s = 1;
  for (const it of items) {
    if (!it.punch) continue;
    const d = t - it.start;
    if (d < 0 || d > 0.9) continue;
    // len nhanh 0.12s, ve cham — kieu "zoom punch" cua reels
    const k = d < 0.12 ? d / 0.12 : Math.exp(-(d - 0.12) * 5.5);
    s = Math.max(s, 1 + 0.07 * k);
  }
  return s;
}
