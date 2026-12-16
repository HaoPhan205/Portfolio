/**
 * Bat tu khoa trong loi thoai tieng Viet cua video bat dong san.
 *
 * Khong dung AI: luat + tu dien. Nhanh, chay offline, va doan duoc ket qua.
 * Whisper tra ve tung am tiet kem thoi gian; ham nay gom chung thanh cum
 * (vd "3,2" + "tỷ" -> "3,2 TỶ") va gan loai de director chon hieu ung.
 */
import type { KeyKind, Word } from "./types";

export type KeyPhrase = {
  kind: KeyKind;
  text: string;
  /** chi so tu dau, cuoi (gom ca hai) */
  from: number;
  to: number;
  start: number;
  end: number;
  /** Do quan trong de loc khi qua day */
  score: number;
};

const clean = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFC")
    .replace(/^[\s"'“”‘’(\[{.,!?;:…-]+|[\s"'“”‘’)\]}.,!?;:…-]+$/g, "");

const NUM_WORDS: Record<string, number> = {
  "không": 0, "một": 1, "mốt": 1, "hai": 2, "ba": 3, "bốn": 4, "tư": 4, "năm": 5, "lăm": 5,
  "sáu": 6, "bảy": 7, "bẩy": 7, "tám": 8, "chín": 9, "mười": 10, "mươi": 10, "trăm": 100, "rưỡi": 0.5,
};

const isDigitTok = (s: string) => /^\d+([.,]\d+)?$/.test(s);
const isNumWord = (s: string) => s in NUM_WORDS;

/** Don vi theo sau so, nhieu am tiet duoc. Thu tu: dai truoc. */
const UNITS: { toks: string[]; kind: KeyKind; label: string }[] = [
  { toks: ["mét", "vuông"], kind: "area", label: "M²" },
  { toks: ["m2"], kind: "area", label: "M²" },
  { toks: ["m²"], kind: "area", label: "M²" },
  // Whisper hay viet "mét vuông" thanh "m"
  { toks: ["m"], kind: "area", label: "M²" },
  { toks: ["héc", "ta"], kind: "area", label: "HA" },
  { toks: ["hecta"], kind: "area", label: "HA" },
  { toks: ["ha"], kind: "area", label: "HA" },
  { toks: ["sào"], kind: "area", label: "SÀO" },
  { toks: ["tỷ"], kind: "price", label: "TỶ" },
  { toks: ["tỉ"], kind: "price", label: "TỶ" },
  { toks: ["triệu"], kind: "price", label: "TRIỆU" },
  { toks: ["tr"], kind: "price", label: "TRIỆU" },
  { toks: ["usd"], kind: "price", label: "USD" },
  { toks: ["đô"], kind: "price", label: "USD" },
  { toks: ["phòng", "ngủ"], kind: "count", label: "PHÒNG NGỦ" },
  { toks: ["pn"], kind: "count", label: "PN" },
  { toks: ["phòng", "tắm"], kind: "count", label: "PHÒNG TẮM" },
  { toks: ["phòng", "vệ", "sinh"], kind: "count", label: "WC" },
  { toks: ["wc"], kind: "count", label: "WC" },
  { toks: ["toilet"], kind: "count", label: "WC" },
  { toks: ["tầng"], kind: "count", label: "TẦNG" },
  { toks: ["lầu"], kind: "count", label: "LẦU" },
  { toks: ["mặt", "tiền"], kind: "count", label: "MẶT TIỀN" },
  { toks: ["phút"], kind: "count", label: "PHÚT" },
  { toks: ["km"], kind: "count", label: "KM" },
  { toks: ["căn"], kind: "count", label: "CĂN" },
];

const FEATURES: string[][] = [
  "view sông", "view hồ", "view biển", "view công viên", "view landmark", "view thành phố",
  "hồ bơi", "bể bơi", "hồ bơi vô cực", "sổ hồng", "sổ đỏ", "sổ hồng riêng", "căn góc",
  "penthouse", "duplex", "shophouse", "biệt thự", "nhà phố", "sân vườn", "full nội thất",
  "nội thất cao cấp", "ban công", "thang máy", "hầm xe", "gara", "sân thượng", "rooftop",
  "giá tốt", "giá gốc", "chiết khấu", "trả góp", "bàn giao", "pháp lý", "an ninh",
  "ngay trung tâm", "trung tâm", "mặt tiền đường", "hẻm xe hơi", "liên hệ ngay", "chính chủ",
  "sở hữu lâu dài", "smart home", "nhà mới", "giá chỉ",
].map((s) => s.split(" "));

const PLACES: string[][] = [
  "thủ đức", "bình thạnh", "phú nhuận", "gò vấp", "tân bình", "tân phú", "bình tân", "nhà bè",
  "củ chi", "hóc môn", "bình chánh", "cần giờ", "thảo điền", "thủ thiêm", "phú mỹ hưng",
  "hà nội", "sài gòn", "đà nẵng", "nha trang", "vũng tàu", "đà lạt", "phú quốc", "hải phòng",
  "cần thơ", "bình dương", "đồng nai", "long an", "quy nhơn", "hạ long", "hội an",
].map((s) => s.split(" "));

/** Tu chi vi tri dung truoc so: "quận 9", "q7", "phường 2" */
const DISTRICT = new Set(["quận", "q", "huyện", "phường", "p", "đường", "lô", "block", "tòa", "toà"]);
const PLACE_LEAD = new Set(["tại", "ở", "khu", "dự", "án"]);
/** Tu chung dung dau ten rieng, khong dua vao chu 3D */
const GENERIC = new Set(["dự", "án", "căn", "hộ", "khu", "chung", "cư", "tòa", "nhà"]);
/** Ten thuong hieu Latin khong dau: Vinhomes, Masteri, Ecopark */
const isBrand = (w: string) => /^[A-Z][A-Za-z]{3,}$/.test(w) && !/[À-ỹ]/.test(w);
const STOP_CAPS = new Set(["xin", "chào", "dạ", "vâng", "và", "nhé", "nha", "ạ", "mình", "em", "anh", "chị"]);

function matchSeq(toks: string[], i: number, seq: string[]) {
  for (let k = 0; k < seq.length; k++) if (toks[i + k] !== seq[k]) return false;
  return true;
}

/** "3,2" -> "3,2"; "85" -> "85"; ["ba","tỷ"] dung so chu thi doi sang so */
function numberText(raw: string[]): string {
  if (raw.length === 1 && isDigitTok(raw[0])) return raw[0];
  // so bang chu: "ba tỷ rưỡi" -> gom thanh 3,5; truong hop phuc tap giu nguyen chu
  if (raw.every(isNumWord)) {
    const vals = raw.map((w) => NUM_WORDS[w]);
    if (vals.length === 1) return String(vals[0]);
    if (vals.length === 2 && vals[1] === 0.5) return `${vals[0]},5`;
    if (vals.length === 2 && vals[0] < 10 && vals[1] === 10) return String(vals[0] * 10);
  }
  return raw.join(" ").toUpperCase();
}

const SCORE: Record<KeyKind, number> = {
  price: 5,
  name: 4,
  area: 4,
  count: 3,
  location: 3,
  feature: 2,
  custom: 1,
};

/**
 * Bat cum tu khoa. Khong tra cum chong len nhau: cum nao bat truoc thi giu.
 */
export function findKeyPhrases(words: Word[]): KeyPhrase[] {
  const toks = words.map((w) => clean(w.text));
  const used = new Array(toks.length).fill(false);
  const out: KeyPhrase[] = [];

  const push = (kind: KeyKind, from: number, to: number, text: string) => {
    for (let k = from; k <= to; k++) if (used[k]) return;
    for (let k = from; k <= to; k++) used[k] = true;
    out.push({
      kind,
      text,
      from,
      to,
      start: words[from].start,
      end: words[to].end,
      score: SCORE[kind],
    });
  };

  const endsClause = (k: number) => /[.!?;:…,]\s*$/.test(words[k]?.text ?? "");

  // 1) So + don vi. So co the dinh lien don vi: "85m2", "3,2tỷ".
  for (let i = 0; i < toks.length; i++) {
    const glued = toks[i].match(/^(\d+(?:[.,]\d+)?)(m2|m²|m|tỷ|tỉ|tr|triệu|pn|wc|ha|km)$/);
    if (glued) {
      const u = UNITS.find((x) => x.toks.length === 1 && x.toks[0] === glued[2]);
      if (u) push(u.kind, i, i, `${glued[1]} ${u.label}`);
      continue;
    }
    if (!isDigitTok(toks[i]) && !isNumWord(toks[i])) continue;
    // gom so lien tiep: "ba" "tỷ" "rưỡi" xu ly sau don vi; "3" "," "2" da la mot token
    // so dung sau "quan/phuong" -> dia diem, khong phai so luong
    if (i > 0 && DISTRICT.has(toks[i - 1]) && isDigitTok(toks[i])) {
      push("location", i - 1, i, `${toks[i - 1] === "q" ? "QUẬN" : toks[i - 1].toUpperCase()} ${toks[i]}`);
      continue;
    }
    let j = i;
    while (
      j + 1 < toks.length &&
      !endsClause(j) &&
      (isDigitTok(toks[j + 1]) || isNumWord(toks[j + 1])) &&
      toks[j + 1] !== "rưỡi"
    )
      j++;
    // "Quận 9. Căn này" -> dau cau ngan cach, "căn" khong phai don vi cua 9
    const unit = endsClause(j) ? undefined : UNITS.find((u) => matchSeq(toks, j + 1, u.toks));
    if (!unit) continue;
    // so bang chu chi tinh khi co don vi ro rang (tranh bat "hai" trong "hai ben")
    const end = j + unit.toks.length;
    let to = end;
    let num = numberText(toks.slice(i, j + 1));
    // "3 tỷ 2" / "3 tỷ rưỡi"
    if (unit.kind === "price" && !endsClause(end) && toks[end + 1] === "rưỡi") {
      num = `${num},5`;
      to = end + 1;
    } else if (unit.kind === "price" && !endsClause(end) && isDigitTok(toks[end + 1] ?? "") && (toks[end + 1] ?? "").length === 1) {
      num = `${num},${toks[end + 1]}`;
      to = end + 1;
    }
    push(unit.kind, i, to, `${num} ${unit.label}`);
    i = to;
  }

  // 2) Ten rieng: >= 2 tu viet hoa lien nhau (khong tinh tu dau cau),
  //    hoac tu Latin khong dau viet hoa (ten du an: Vinhomes, Masteri...).
  const raw = words.map((w) => w.text.trim().replace(/[.,!?;:…"“”]+$/g, ""));
  const sentenceStart = (i: number) =>
    i === 0 || /[.!?…]\s*$/.test(words[i - 1].text.trim());
  const upperFirst = (w: string) => {
    const c = w.charAt(0);
    return c !== c.toLowerCase() && c === c.toUpperCase();
  };
  const isCap = (i: number) =>
    upperFirst(raw[i]) && /^[\p{L}\d]+$/u.test(raw[i]) && !STOP_CAPS.has(toks[i]) && !used[i];
  for (let i = 0; i < raw.length; i++) {
    if (!isCap(i)) continue;
    let j = i;
    while (j + 1 < raw.length && isCap(j + 1) && !/[.!?,]$/.test(words[j].text.trim())) j++;
    const len = j - i + 1;
    const latinBrand = raw.slice(i, j + 1).some(isBrand);
    const startsSentence = sentenceStart(i);
    if (len >= 2 && (!startsSentence || len >= 3 || latinBrand)) {
      const lead = i > 0 ? toks[i - 1] : "";
      // bo chu chung o dau: "Dự án Masteri" -> "MASTERI"
      let a = i;
      while (a < j && GENERIC.has(toks[a])) a++;
      if (a < j && GENERIC.has(toks[a - 1] + " " + toks[a])) a++;
      const isPlace = PLACE_LEAD.has(lead) && !raw.slice(a, j + 1).some(isBrand);
      push(isPlace ? "location" : "name", a, j, raw.slice(a, j + 1).join(" ").toUpperCase());
    } else if (len === 1 && latinBrand && !startsSentence) {
      push("name", i, i, raw[i].toUpperCase());
    }
    i = j;
  }

  // 3) Dia danh: "quận 9" da bat o tren; them ten quen thuoc.
  for (let i = 0; i < toks.length; i++) {
    for (const p of PLACES) {
      if (matchSeq(toks, i, p)) {
        push("location", i, i + p.length - 1, p.join(" ").toUpperCase());
        break;
      }
    }
  }

  // 4) Tien ich / dac diem.
  for (let i = 0; i < toks.length; i++) {
    let best: string[] | null = null;
    for (const f of FEATURES) if (matchSeq(toks, i, f) && (!best || f.length > best.length)) best = f;
    if (best && best.join(" ") !== "giá chỉ") push("feature", i, i + best.length - 1, best.join(" ").toUpperCase());
  }

  out.sort((a, b) => a.start - b.start);
  return out;
}

/**
 * Loc cho thoang: moi cum can cach cum truoc toi thieu `gap` giay; neu chen
 * nhau thi giu cum diem cao. Hai cum "count" sat nhau gop thanh hai dong.
 */
export function thinPhrases(list: KeyPhrase[], gap = 1.1, maxPerMinute = 30): KeyPhrase[] {
  const merged: KeyPhrase[] = [];
  for (const p of list) {
    const prev = merged[merged.length - 1];
    if (
      prev &&
      (prev.kind === "count" || prev.kind === "area") &&
      (p.kind === "count" || p.kind === "area") &&
      p.start - prev.end < 1.2 &&
      !prev.text.includes("\n")
    ) {
      merged[merged.length - 1] = {
        ...prev,
        text: `${prev.text}\n${p.text}`,
        to: p.to,
        end: p.end,
        score: Math.max(prev.score, p.score) + 0.5,
      };
      continue;
    }
    merged.push(p);
  }

  const kept: KeyPhrase[] = [];
  for (const p of merged) {
    const prev = kept[kept.length - 1];
    if (prev && p.start - prev.start < gap) {
      if (p.score > prev.score) kept[kept.length - 1] = p;
      continue;
    }
    kept.push(p);
  }

  if (!kept.length) return kept;
  const minutes = Math.max(1 / 6, (kept[kept.length - 1].end - kept[0].start) / 60);
  const cap = Math.max(5, Math.round(maxPerMinute * minutes));
  if (kept.length <= cap) return kept;
  const top = [...kept].sort((a, b) => b.score - a.score || a.start - b.start).slice(0, cap);
  return top.sort((a, b) => a.start - b.start);
}
