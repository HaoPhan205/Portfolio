/**
 * Thong so giao file theo nen tang.
 *
 * NGUON — kiem ngay 11/12/2026:
 * - YouTube: trang ho tro chinh thuc "Recommended upload encoding settings"
 *   https://support.google.com/youtube/answer/1722171
 *   Bang bitrate SDR va audio la so chinh thuc cua YouTube.
 * - TikTok: 1080x1920 / 9:16 / MP4 H.264 la khuyen nghi cua TikTok; con so
 *   bitrate 6-8 Mbps la tu huong dan ben thu ba, TikTok khong cong bo nguong
 *   cung cho video thuong (chi ads co nguong). Da danh dau "uoc".
 * - Instagram Reels: 1080x1920 / 9:16, toi thieu 720px va 30fps, dai ty le
 *   chap nhan tu 1.91:1 den 9:16.
 *
 * Thong so nen tang DOI THEO THOI GIAN. Truoc moi dot giao file quan trong,
 * mo lai trang nguon o cot cuoi de doi chieu.
 */

export type SpecRow = { label: string; value: string; note?: string };

export type Platform = {
  id: string;
  name: string;
  tagline: string;
  source?: { label: string; url: string };
  rows: SpecRow[];
  checklist: string[];
};

export const PLATFORMS: Platform[] = [
  {
    id: "youtube",
    name: "YouTube",
    tagline: "Ngang 16:9 — số bitrate dưới đây là khuyến nghị chính thức",
    source: {
      label: "support.google.com/youtube/answer/1722171",
      url: "https://support.google.com/youtube/answer/1722171",
    },
    rows: [
      { label: "Container", value: "MP4" },
      { label: "Codec hình", value: "H.264", note: "chroma 4:2:0, progressive" },
      { label: "Không gian màu", value: "Rec. 709 cho SDR" },
      { label: "Bitrate 1080p", value: "8 Mbps", note: "24/25/30 fps · 12 Mbps nếu 48/50/60 fps" },
      { label: "Bitrate 1440p", value: "16 Mbps", note: "24 Mbps nếu high frame rate" },
      { label: "Bitrate 2160p (4K)", value: "35–45 Mbps", note: "53–68 Mbps nếu high frame rate" },
      { label: "Audio", value: "384 kbps stereo", note: "mono 128 · 5.1 512 kbps" },
      { label: "Frame rate", value: "Giữ đúng fps lúc quay", note: "không đổi fps khi xuất" },
    ],
    checklist: [
      "Nội dung interlaced phải de-interlace trước khi upload",
      "Xuất đúng fps đã quay, đừng đổi 23.976 thành 30",
      "Gắn thumbnail riêng, không để YouTube tự chọn khung",
      "Kiểm lại trên bản private trước khi công khai",
    ],
  },
  {
    id: "tiktok",
    name: "TikTok",
    tagline: "Dọc toàn màn hình 9:16",
    rows: [
      { label: "Độ phân giải", value: "1080 × 1920" },
      { label: "Tỷ lệ", value: "9:16", note: "1:1 và 16:9 được nhận nhưng sẽ có viền" },
      { label: "Container", value: "MP4 hoặc MOV" },
      { label: "Codec", value: "H.264 + AAC" },
      { label: "Bitrate", value: "~6–8 Mbps ở 1080p30", note: "ước — TikTok không công bố ngưỡng cứng cho video thường" },
      { label: "Độ dài tối thiểu", value: "3 giây" },
      { label: "Frame rate", value: "30 hoặc 60 fps" },
    ],
    checklist: [
      "Chừa vùng an toàn: chữ và logo tránh mép dưới và mép phải, nơi UI che",
      "TikTok nén mạnh — độ phân giải cao + bitrate cao có thể ra kết quả rỗ hơn bản vừa phải",
      "Phụ đề cháy vào hình, đừng dựa vào caption của app",
    ],
  },
  {
    id: "reels",
    name: "Instagram Reels",
    tagline: "Dọc 9:16, yêu cầu tối thiểu khá thấp nên đừng xuất theo mức tối thiểu",
    rows: [
      { label: "Độ phân giải", value: "1080 × 1920", note: "tối thiểu 720px" },
      { label: "Tỷ lệ", value: "9:16", note: "dải chấp nhận 1.91:1 đến 9:16" },
      { label: "Container", value: "MP4 (H.264) hoặc MOV" },
      { label: "Codec âm thanh", value: "AAC" },
      { label: "Frame rate", value: "tối thiểu 30 fps" },
      { label: "Kích thước file", value: "tối đa 4 GB" },
      { label: "Ảnh bìa", value: "1080 × 1920" },
    ],
    checklist: [
      "Chừa vùng an toàn trên dưới cho UI của Reels",
      "Ảnh bìa bị crop khác nhau giữa tab Reels và lưới profile — kiểm cả hai",
      "Đừng xuất ở mức tối thiểu 720p chỉ vì nó được chấp nhận",
    ],
  },
  {
    id: "led",
    name: "Màn LED sân khấu",
    tagline: "Không có chuẩn chung — độ phân giải do bảng LED quyết định",
    rows: [
      { label: "Độ phân giải", value: "Bằng đúng số pixel thật của bảng LED" },
      { label: "Tỷ lệ", value: "Thường rất rộng hoặc rất lạ", note: "dùng máy tính bên dưới" },
      { label: "Codec", value: "H.264 bitrate cao, hoặc ProRes nếu máy phát đọc được" },
      { label: "Màu", value: "Tăng tương phản, LED ăn sáng khác màn hình" },
      { label: "Chi tiết nhỏ", value: "Tránh chữ mảnh và nét 1px" },
    ],
    checklist: [
      "Hỏi ban kỹ thuật số pixel thật của bảng, đừng suy từ kích thước mét",
      "Hỏi máy phát đọc codec gì — nhiều máy chỉ đọc H.264",
      "Gửi bản thử sớm để chiếu lên bảng thật, màu trên laptop luôn khác",
      "Chuẩn bị bản dự phòng độ phân giải thấp hơn",
    ],
  },
];

export const getPlatform = (id: string) =>
  PLATFORMS.find((p) => p.id === id) ?? PLATFORMS[0];
