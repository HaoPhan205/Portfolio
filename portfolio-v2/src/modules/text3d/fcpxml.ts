/**
 * Viet file FCPXML 1.9 cho Final Cut Pro (10.5 tro len doc duoc).
 *
 * Timeline: video goc o mach chinh; cac lop chu va lop nguoi tach nen la
 * clip noi (connected clip) o cac lane phia tren, dung thoi diem.
 * Ham thuan, kiem bang DTD cua Apple (xmllint --dtdvalid).
 */

export type FcpOverlay = {
  file: string;
  name: string;
  /** giay tren timeline */
  start: number;
  duration: number;
  lane: number;
  role: "text" | "person";
};

export type FcpInput = {
  projectName: string;
  /** Duong dan tuyet doi thu muc chua file tren may Mac, vd /Users/ten/Movies/Reel */
  folder: string;
  mainFile: string;
  width: number;
  height: number;
  fps: number;
  duration: number;
  audio: { channels: number; rate: number } | null;
  overlays: FcpOverlay[];
  /** Kich thuoc that cua cac lop (khac video goc khi xuat lop 1080p) */
  overlaySize?: { width: number; height: number };
};

/** fps -> [tu, mau] cua thoi luong mot khung, dung dang FCP hay dung */
export function frameDuration(fps: number): [number, number] {
  const ntsc: Record<string, [number, number]> = {
    "23.976": [1001, 24000],
    "29.97": [1001, 30000],
    "59.94": [1001, 60000],
  };
  const key = fps.toFixed(3).replace(/0+$/, "").replace(/\.$/, "");
  const hit = ntsc[fps.toFixed(3)] ?? ntsc[key] ?? ntsc[fps.toFixed(2)];
  if (hit) return hit;
  return [100, Math.round(fps * 100)];
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** file:// URL, ma hoa tung doan (dau cach, tieng Viet...) */
export function fileUrl(folder: string, file: string) {
  const parts = `${folder.replace(/\/+$/, "")}/${file}`.split("/").map((p) => encodeURIComponent(p.normalize("NFC")));
  return `file://${parts.join("/")}`;
}

export function buildFcpxml(x: FcpInput): string {
  const [num, den] = frameDuration(x.fps);
  const fps = den / num;
  const frames = (sec: number) => Math.max(0, Math.round(sec * fps));
  const T = (sec: number) => {
    const f = frames(sec);
    return f === 0 ? "0s" : `${f * num}/${den}s`;
  };
  const totalF = frames(x.duration);
  const total = `${totalF * num}/${den}s`;

  const scaled =
    x.overlaySize && (x.overlaySize.width !== x.width || x.overlaySize.height !== x.height);
  const ovFormat = scaled ? "r2" : "r1";
  const assets: string[] = [];
  const mainAudio = x.audio
    ? ` hasAudio="1" audioSources="1" audioChannels="${x.audio.channels}" audioRate="${x.audio.rate}"`
    : "";
  assets.push(
    `    <asset id="a0" name="${esc(x.mainFile)}" start="0s" duration="${total}" hasVideo="1" format="r1" videoSources="1"${mainAudio}>\n` +
      `      <media-rep kind="original-media" src="${esc(fileUrl(x.folder, x.mainFile))}"/>\n` +
      `    </asset>`,
  );
  x.overlays.forEach((o, i) => {
    assets.push(
      `    <asset id="a${i + 1}" name="${esc(o.name)}" start="0s" duration="${T(o.duration)}" hasVideo="1" format="${ovFormat}" videoSources="1">\n` +
        `      <media-rep kind="original-media" src="${esc(fileUrl(x.folder, o.file))}"/>\n` +
        `    </asset>`,
    );
  });

  const connected = x.overlays
    .map((o, i) => {
      const dur = Math.min(frames(o.duration), totalF - frames(o.start));
      if (dur <= 0) return "";
      const role = o.role === "person" ? ' videoRole="video"' : ' videoRole="titles"';
      return `            <asset-clip ref="a${i + 1}" lane="${o.lane}" offset="${T(o.start)}" name="${esc(o.name)}" start="0s" duration="${dur * num}/${den}s"${role}/>`;
    })
    .filter(Boolean)
    .join("\n");

  const audioAttrs = x.audio ? ` audioLayout="${x.audio.channels > 1 ? "stereo" : "mono"}" audioRate="48k"` : "";
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE fcpxml>
<fcpxml version="1.9">
  <resources>
    <format id="r1" frameDuration="${num}/${den}s" width="${x.width}" height="${x.height}" colorSpace="1-1-1 (Rec. 709)"/>
${scaled ? `    <format id="r2" frameDuration="${num}/${den}s" width="${x.overlaySize!.width}" height="${x.overlaySize!.height}" colorSpace="1-1-1 (Rec. 709)"/>\n` : ""}${assets.join("\n")}
  </resources>
  <event name="${esc(x.projectName)}">
    <project name="${esc(x.projectName)}">
      <sequence format="r1" duration="${total}" tcStart="0s" tcFormat="NDF"${audioAttrs}>
        <spine>
          <asset-clip ref="a0" offset="0s" name="${esc(x.mainFile)}" start="0s" duration="${total}" tcFormat="NDF"${x.audio ? ' audioRole="dialogue"' : ""}>
${connected}
          </asset-clip>
        </spine>
      </sequence>
    </project>
  </event>
</fcpxml>
`;
}

/**
 * Xep lane: chu sau lung o duoi, lop nguoi de len tren chung, chu truoc mat
 * tren cung. Hai clip chong thoi gian cung lop thi len lane khac.
 */
export function assignLanes<T extends { start: number; duration: number; role: "behind" | "person" | "front" }>(
  clips: T[],
): (T & { lane: number })[] {
  const pack = (list: T[], base: number) => {
    const ends: number[] = [];
    return list
      .sort((a, b) => a.start - b.start)
      .map((c) => {
        let k = ends.findIndex((e) => e <= c.start + 1e-3);
        if (k < 0) {
          k = ends.length;
          ends.push(0);
        }
        ends[k] = c.start + c.duration;
        return { ...c, lane: base + k };
      });
  };
  const behind = pack(clips.filter((c) => c.role === "behind"), 1);
  const bTop = behind.reduce((m, c) => Math.max(m, c.lane), 0);
  const person = pack(clips.filter((c) => c.role === "person"), bTop + 1);
  const pTop = person.reduce((m, c) => Math.max(m, c.lane), bTop);
  const front = pack(clips.filter((c) => c.role === "front"), pTop + 1);
  return [...behind, ...person, ...front].sort((a, b) => a.start - b.start);
}
