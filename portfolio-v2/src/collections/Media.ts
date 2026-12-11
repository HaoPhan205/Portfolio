import type { CollectionConfig } from "payload";

export const Media: CollectionConfig = {
  slug: "media",
  admin: { useAsTitle: "filename" },
  access: { read: () => true },
  upload: {
    staticDir: "public/uploads",
    // Cat san cac kich thuoc hay dung tren trang, de khong bao gio
    // day anh 4K xuong dien thoai.
    imageSizes: [
      { name: "thumb", width: 540, height: undefined, formatOptions: { format: "webp" } },
      { name: "card", width: 1080, height: undefined, formatOptions: { format: "webp" } },
      { name: "hero", width: 2160, height: undefined, formatOptions: { format: "webp" } },
    ],
    mimeTypes: ["image/*"],
  },
  fields: [
    {
      name: "alt",
      type: "text",
      required: true,
      localized: true,
      label: { vi: "Mô tả ảnh (alt)", en: "Alt text" },
      admin: {
        description: {
          vi: "Bắt buộc. Người dùng trình đọc màn hình và Google đều đọc dòng này.",
          en: "Required. Screen readers and Google both read this.",
        },
      },
    },
  ],
};
