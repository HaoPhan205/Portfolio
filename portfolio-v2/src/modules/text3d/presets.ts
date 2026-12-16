/**
 * Du lieu thuan cho cong cu chu 3D: font va chat lieu.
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

export const MATERIAL_LABEL = Object.fromEntries(MATERIALS.map((m) => [m.id, m.label])) as Record<MaterialId, string>;
