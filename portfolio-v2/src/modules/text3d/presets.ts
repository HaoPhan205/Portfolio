/**
 * Du lieu thuan cho cong cu chu 3D: font, chat lieu, khung hinh, animation.
 * Khong import three o day de file nay con dung duoc o phia server.
 */

export type FontId = "inter" | "montserrat";

export const FONTS: { id: FontId; label: string; url: string }[] = [
  { id: "inter", label: "Inter Display Black", url: "/fonts/inter-display-black.typeface.json" },
  { id: "montserrat", label: "Montserrat ExtraBold", url: "/fonts/montserrat-extrabold.typeface.json" },
];

export type MaterialId = "chrome" | "gold" | "gloss" | "glass" | "teal";

export type MaterialSpec = {
  id: MaterialId;
  label: string;
  color: string;
  metalness: number;
  roughness: number;
  /** Lop phu bong tren be mat, 0 = tat */
  clearcoat: number;
  transmission: number;
  ior: number;
  /** Mau canh ben cua khoi chu; null = dung chung mau mat */
  sideColor: string | null;
  envIntensity: number;
};

export const MATERIALS: MaterialSpec[] = [
  {
    id: "chrome",
    label: "Chrome",
    color: "#ffffff",
    metalness: 1,
    roughness: 0.08,
    clearcoat: 0,
    transmission: 0,
    ior: 1.5,
    sideColor: "#c8d2de",
    envIntensity: 1.6,
  },
  {
    id: "gold",
    label: "Vàng",
    color: "#f6c96b",
    metalness: 1,
    roughness: 0.18,
    clearcoat: 0,
    transmission: 0,
    ior: 1.5,
    sideColor: "#a9792a",
    envIntensity: 1.5,
  },
  {
    id: "gloss",
    label: "Trắng bóng",
    color: "#ffffff",
    metalness: 0,
    roughness: 0.22,
    clearcoat: 1,
    transmission: 0,
    ior: 1.5,
    sideColor: "#d8dde4",
    envIntensity: 1,
  },
  {
    id: "glass",
    label: "Kính",
    color: "#eaf4f6",
    metalness: 0,
    roughness: 0.05,
    clearcoat: 1,
    transmission: 0.92,
    ior: 1.45,
    sideColor: null,
    envIntensity: 1.4,
  },
  {
    id: "teal",
    label: "Teal",
    color: "#2fb8b0",
    metalness: 0.65,
    roughness: 0.2,
    clearcoat: 1,
    transmission: 0,
    ior: 1.5,
    sideColor: "#13605d",
    envIntensity: 1.2,
  },
];

export const getMaterial = (id: MaterialId) =>
  MATERIALS.find((m) => m.id === id) ?? MATERIALS[0];

export type FrameId = "9:16" | "1:1" | "16:9";

export const FRAMES: { id: FrameId; label: string; w: number; h: number }[] = [
  { id: "9:16", label: "Dọc 9:16", w: 1080, h: 1920 },
  { id: "1:1", label: "Vuông 1:1", w: 1080, h: 1080 },
  { id: "16:9", label: "Ngang 16:9", w: 1920, h: 1080 },
];

export const getFrame = (id: FrameId) => FRAMES.find((f) => f.id === id) ?? FRAMES[0];

export type AnimId = "none" | "pop" | "spin" | "rise";

export const ANIMS: { id: AnimId; label: string }[] = [
  { id: "none", label: "Đứng yên" },
  { id: "pop", label: "Bật lên" },
  { id: "spin", label: "Xoay vào" },
  { id: "rise", label: "Trượt lên" },
];

export type Settings = {
  text: string;
  font: FontId;
  material: MaterialId;
  frame: FrameId;
  size: number;
  depth: number;
  bevel: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  posX: number;
  posY: number;
  lightAngle: number;
  lightPower: number;
  anim: AnimId;
  duration: number;
};

export const DEFAULTS: Settings = {
  text: "787 COCHRAN AVE",
  font: "inter",
  material: "chrome",
  frame: "9:16",
  size: 1,
  depth: 0.18,
  bevel: 0.02,
  rotX: -8,
  rotY: 14,
  rotZ: 0,
  posX: 0,
  posY: -0.1,
  lightAngle: 35,
  lightPower: 1,
  anim: "pop",
  duration: 1.2,
};

/** easeOutCubic — dung cho moi animation vao */
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/** Tra ve bien doi tai thoi diem p (0..1) cua mot animation. */
export function animAt(anim: AnimId, p: number) {
  const e = easeOut(Math.min(1, Math.max(0, p)));
  switch (anim) {
    case "pop":
      return { scale: 0.72 + 0.28 * e, extraRotY: 0, offsetY: 0, opacity: e };
    case "spin":
      return { scale: 1, extraRotY: (1 - e) * 95, offsetY: 0, opacity: e };
    case "rise":
      return { scale: 1, extraRotY: 0, offsetY: (1 - e) * -0.55, opacity: e };
    default:
      return { scale: 1, extraRotY: 0, offsetY: 0, opacity: 1 };
  }
}
