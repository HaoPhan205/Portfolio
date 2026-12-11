/**
 * Timecode <-> frame, co xu ly drop-frame.
 *
 * Drop-frame la cho de sai nhat: 29.97 khong phai 29.97 frame/giay ma la
 * 30 frame danh so tren 30000/1001 giay thuc. De timecode khong lech dong ho,
 * SMPTE bo 2 so dem moi phut, tru cac phut chia het cho 10.
 * 59.94 bo 4 so dem moi phut.
 * "Bo so dem" chu khong phai bo frame — khong he mat hinh.
 */

export type Fps = {
  id: string;
  label: string;
  /** So frame moi giay khi danh so timecode (24, 25, 30, 50, 60). */
  nominal: number;
  dropFrame: boolean;
  /** NTSC: thoi gian thuc = nominal / 1.001 */
  ntsc: boolean;
};

export const FPS_LIST: Fps[] = [
  { id: "23.976", label: "23.976 — 24p NTSC", nominal: 24, dropFrame: false, ntsc: true },
  { id: "24", label: "24 — phim", nominal: 24, dropFrame: false, ntsc: false },
  { id: "25", label: "25 — PAL", nominal: 25, dropFrame: false, ntsc: false },
  { id: "29.97df", label: "29.97 drop-frame", nominal: 30, dropFrame: true, ntsc: true },
  { id: "29.97ndf", label: "29.97 non-drop", nominal: 30, dropFrame: false, ntsc: true },
  { id: "30", label: "30", nominal: 30, dropFrame: false, ntsc: false },
  { id: "50", label: "50 — PAL HFR", nominal: 50, dropFrame: false, ntsc: false },
  { id: "59.94df", label: "59.94 drop-frame", nominal: 60, dropFrame: true, ntsc: true },
  { id: "60", label: "60", nominal: 60, dropFrame: false, ntsc: false },
];

export const getFps = (id: string): Fps =>
  FPS_LIST.find((f) => f.id === id) ?? FPS_LIST[2];

const pad = (n: number, w = 2) => String(Math.abs(n)).padStart(w, "0");

/** Chap nhan HH:MM:SS:FF, HH:MM:SS;FF, hoac chi so frame. */
export function parseTimecode(input: string, fps: Fps): number | null {
  const raw = input.trim();
  if (raw === "") return null;

  if (/^\d+$/.test(raw)) return Number(raw);

  const parts = raw.split(/[:;.,]/);
  if (parts.length !== 4 || parts.some((p) => p === "" || !/^\d+$/.test(p))) {
    return null;
  }

  const [hh, mm, ss, ff] = parts.map(Number);
  if (mm > 59 || ss > 59 || ff >= fps.nominal) return null;

  const totalMinutes = hh * 60 + mm;
  let frames = (hh * 3600 + mm * 60 + ss) * fps.nominal + ff;

  if (fps.dropFrame) {
    const dropPerMinute = fps.nominal / 15; // 30 -> 2, 60 -> 4
    frames -= dropPerMinute * (totalMinutes - Math.floor(totalMinutes / 10));
  }

  return frames;
}

export function framesToTimecode(frames: number, fps: Fps): string {
  if (!Number.isFinite(frames) || frames < 0) return "--:--:--:--";

  let f = Math.round(frames);
  const n = fps.nominal;

  if (fps.dropFrame) {
    const dropPerMinute = n / 15;
    const framesPerMinute = n * 60 - dropPerMinute;
    const framesPer10Minutes = n * 60 * 10 - dropPerMinute * 9;

    const tenMinuteBlocks = Math.floor(f / framesPer10Minutes);
    const remainder = f % framesPer10Minutes;

    f += dropPerMinute * 9 * tenMinuteBlocks;
    if (remainder >= dropPerMinute) {
      f += dropPerMinute * Math.floor((remainder - dropPerMinute) / framesPerMinute);
    }
  }

  const ff = f % n;
  const ss = Math.floor(f / n) % 60;
  const mm = Math.floor(f / (n * 60)) % 60;
  const hh = Math.floor(f / (n * 3600));

  const sep = fps.dropFrame ? ";" : ":";
  return `${pad(hh)}:${pad(mm)}:${pad(ss)}${sep}${pad(ff)}`;
}

/** Thoi gian thuc (giay) cua mot so luong frame. */
export function framesToSeconds(frames: number, fps: Fps): number {
  const rate = fps.ntsc ? (fps.nominal * 1000) / 1001 : fps.nominal;
  return frames / rate;
}

export function formatSeconds(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds)) return "—";
  const hh = Math.floor(totalSeconds / 3600);
  const mm = Math.floor((totalSeconds % 3600) / 60);
  const ss = totalSeconds % 60;
  return `${pad(hh)}:${pad(mm)}:${ss.toFixed(3).padStart(6, "0")}`;
}

/** Chuyen timecode sang fps khac, giu nguyen so frame. */
export function convertFrames(frames: number, from: Fps, to: Fps): number {
  return Math.round(framesToSeconds(frames, from) * (to.ntsc ? (to.nominal * 1000) / 1001 : to.nominal));
}
