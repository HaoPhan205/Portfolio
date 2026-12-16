import type { CollectionConfig } from "payload";
import { staffOnly } from "@/access";

/**
 * Noi dung du an. Cac field localized: true tu dong co hai ban vi/en
 * trong admin, chuyen qua lai bang bo chon locale o goc tren.
 */
export const Projects: CollectionConfig = {
  slug: "projects",
  labels: {
    singular: { vi: "Dự án", en: "Project" },
    plural: { vi: "Dự án", en: "Projects" },
  },
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "client", "year", "featured", "_status"],
    description: {
      vi: "Phần 'Tôi đã làm gì' là phần khách đọc kỹ nhất — viết cụ thể, đừng viết chung chung.",
      en: "Clients read 'What I did' most closely — be specific.",
    },
  },
  // Ai cung doc duoc; chi owner/editor dang active moi them, sua, xoa.
  // (Mac dinh cua Payload la "moi user da dang nhap" -> member tu dang ky
  // cung sua duoc qua API. Khoa lai o day.)
  access: { read: () => true, create: staffOnly, update: staffOnly, delete: staffOnly },
  versions: { drafts: true },
  fields: [
    {
      type: "row",
      fields: [
        { name: "title", type: "text", required: true, localized: true, admin: { width: "60%" } },
        { name: "year", type: "number", required: true, defaultValue: 2026, admin: { width: "40%" } },
      ],
    },
    {
      name: "slug",
      type: "text",
      required: true,
      unique: true,
      index: true,
      admin: { description: { vi: "Phần sau /work/ trên URL", en: "The part after /work/" } },
    },
    {
      type: "row",
      fields: [
        { name: "client", type: "text", required: true, admin: { width: "50%" } },
        { name: "kind", type: "text", required: true, localized: true, admin: { width: "50%" } },
      ],
    },
    { name: "featured", type: "checkbox", defaultValue: false },
    { name: "cover", type: "upload", relationTo: "media" },
    { name: "summary", type: "textarea", required: true, localized: true },
    {
      type: "tabs",
      tabs: [
        {
          label: { vi: "Nội dung case study", en: "Case study" },
          fields: [
            { name: "context", type: "richText", localized: true },
            { name: "problem", type: "richText", localized: true },
            { name: "whatIDid", type: "richText", localized: true },
            { name: "result", type: "richText", localized: true },
          ],
        },
        {
          label: { vi: "Thông tin", en: "Facts" },
          fields: [
            { name: "role", type: "text", localized: true },
            { name: "period", type: "text", localized: true },
            { name: "tools", type: "text" },
            { name: "deliverable", type: "text", localized: true },
            {
              name: "tags",
              type: "array",
              localized: true,
              fields: [{ name: "label", type: "text", required: true }],
            },
          ],
        },
        {
          label: { vi: "Hình ảnh", en: "Stills" },
          fields: [
            {
              name: "stills",
              type: "array",
              fields: [
                { name: "image", type: "upload", relationTo: "media", required: true },
                { name: "caption", type: "text", localized: true },
              ],
            },
          ],
        },
      ],
    },
  ],
};
