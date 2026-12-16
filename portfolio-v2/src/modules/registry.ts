import dynamic from "next/dynamic";
import type { ComponentType } from "react";

/**
 * MODULE REGISTRY
 *
 * Them cong cu moi = them MOT entry o day + mot file component.
 * Khong phai sua sidebar, dashboard, command palette hay router —
 * ca ba doc tu danh sach nay.
 *
 * Moi component duoc dynamic import, nen JS cua mot cong cu chi tai
 * khi nguoi dung mo dung trang cong cu do.
 */

export type ModuleCategory = "video" | "project" | "dev";

export type ToolModule = {
  id: string;
  name: { vi: string; en: string };
  summary: { vi: string; en: string };
  category: ModuleCategory;
  /** Tu khoa de tim trong command palette */
  keywords: string[];
  Component: ComponentType;
};

export const CATEGORY_LABEL: Record<ModuleCategory, { vi: string; en: string }> = {
  video: { vi: "Hình ảnh", en: "Picture" },
  project: { vi: "Dự án", en: "Project" },
  dev: { vi: "Lập trình", en: "Dev" },
};

export const MODULES: ToolModule[] = [
  {
    id: "timecode",
    name: { vi: "Timecode", en: "Timecode" },
    summary: {
      vi: "Đổi timecode ↔ frame ↔ giây thực, mọi fps, có drop-frame",
      en: "Timecode ↔ frames ↔ real seconds, every fps, drop-frame aware",
    },
    category: "video",
    keywords: ["timecode", "frame", "fps", "drop", "29.97", "23.976", "giay"],
    Component: dynamic(() => import("./timecode/ui").then((m) => m.TimecodeTool)),
  },
  {
    id: "delivery",
    name: { vi: "Thông số giao file", en: "Delivery spec" },
    summary: {
      vi: "Thông số xuất theo nền tảng, kèm checklist và nguồn tra",
      en: "Export specs per platform, with a checklist and sources",
    },
    category: "video",
    keywords: ["delivery", "export", "xuat", "youtube", "tiktok", "reels", "led", "bitrate"],
    Component: dynamic(() => import("./delivery/ui").then((m) => m.DeliveryTool)),
  },
  {
    id: "text3d",
    name: { vi: "Chữ 3D", en: "3D title" },
    summary: {
      vi: "Tải video agent lên: app nghe lời thoại, tự dựng chữ 3D theo giọng nói kiểu reel bất động sản, tách nền để chữ nằm sau lưng. Sửa từng chữ, xuất MP4 hoặc Final Cut.",
      en: "Upload an agent video: the app listens, auto-builds real-estate-style 3D titles synced to speech, cuts out the person so titles sit behind them. Edit, then export MP4 or Final Cut.",
    },
    category: "video",
    keywords: ["3d", "text", "chu", "title", "tieu de", "bat dong san", "real estate", "reel", "agent", "fcpxml", "final cut", "tach nen"],
    Component: dynamic(() => import("./text3d/ui").then((m) => m.Text3DTool)),
  },
  {
    id: "naming",
    name: { vi: "Đặt tên file", en: "File naming" },
    summary: {
      vi: "Sinh tên file theo quy ước, kèm script rename hàng loạt",
      en: "Build names from a convention, with a batch rename script",
    },
    category: "project",
    keywords: ["naming", "ten file", "rename", "quy uoc", "scene", "take"],
    Component: dynamic(() => import("./naming/ui").then((m) => m.NamingTool)),
  },
  {
    id: "storage",
    name: { vi: "Dung lượng & thẻ nhớ", en: "Storage" },
    summary: {
      vi: "Ước dung lượng quay, số thẻ nhớ và ổ backup cần mang",
      en: "Estimate footage size, cards and backup drives to bring",
    },
    category: "project",
    keywords: ["storage", "dung luong", "the nho", "backup", "gb", "bitrate"],
    Component: dynamic(() => import("./storage/ui").then((m) => m.StorageTool)),
  },
];

export const getModule = (id: string) => MODULES.find((m) => m.id === id);
