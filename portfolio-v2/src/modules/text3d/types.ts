/**
 * Kieu du lieu cua studio chu 3D. File thuan, khong import three hay DOM,
 * de keyword / director / fcpxml chay va test duoc ngoai trinh duyet.
 */
import type { FontId, MaterialId } from "./presets";

/** Mot tu (am tiet voi tieng Viet) Whisper nghe duoc, thoi gian tinh bang giay. */
export type Word = { text: string; start: number; end: number };

/** Mau phan tich nguoi trong khung, toa do 0..1 theo khung (y huong xuong). */
export type AgentSample = {
  t: number;
  found: boolean;
  top: number;
  bottom: number;
  left: number;
  right: number;
  /** Tam ngang cua phan dau (hang tren cung cua mask) */
  headX: number;
  /** Ty le dien tich nguoi tren khung */
  area: number;
  /** Khuon mat lon nhat (MediaPipe Face Detector), neu thay */
  face?: { x: number; top: number; bottom: number } | null;
};

export type KeyKind =
  | "price"
  | "area"
  | "count"
  | "name"
  | "location"
  | "feature"
  | "custom";

export type AnimInId =
  | "rise"
  | "slam"
  | "count"
  | "flip"
  | "extrude"
  | "cascade"
  | "zoom"
  | "type";

export type AnimOutId = "flyback" | "drop" | "scatter" | "swipe" | "spin" | "pop";

export type Layer = "behind" | "front";

export type TextItem = {
  id: string;
  text: string;
  kind: KeyKind;
  start: number;
  end: number;
  /** Chi so tu trong transcript sinh ra muc nay, de to mau trong ban loi thoai */
  words: [number, number] | null;
  layer: Layer;
  /** Tam khoi chu, 0..1 theo khung, y huong xuong */
  x: number;
  y: number;
  /** Be ngang toi da cua khoi chu, ty le theo be ngang khung */
  size: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  material: MaterialId;
  font: FontId;
  /** Do day khoi, 0..1 theo chieu cao chu */
  depth: number;
  animIn: AnimInId;
  animOut: AnimOutId;
  inDur: number;
  outDur: number;
  /** Dao dong nhe khi dung yen */
  idle: boolean;
  /** Day camera (zoom nhanh) luc chu xuat hien */
  punch: boolean;
  /** 0..1: muc chu bam theo nguoi khi nguoi tien lai gan */
  follow: number;
  /** Nhan manh tinh tu giong noi, 0..1. Chi de tham khao trong UI. */
  emphasis: number;
};

export type StyleId = "luxury" | "clean" | "bold";

export type Project = {
  version: 1;
  /** ten + kich thuoc + ngay sua: nhan dien lai dung file khi mo lai */
  fileKey: string;
  fileName: string;
  duration: number;
  width: number;
  height: number;
  fps: number;
  words: Word[];
  agent: AgentSample[];
  /** Am luong RMS, moi o = ENERGY_STEP giay, da chuan hoa 0..1 */
  energy: number[];
  items: TextItem[];
  style: StyleId;
  /** Do mem vien tach nguoi, px o 1080p */
  feather: number;
  /** Do bong do cua chu lop truoc, 0..1 */
  shadow: number;
};

export const ENERGY_STEP = 0.02;
