import type { CollectionConfig } from "payload";

export const Users: CollectionConfig = {
  slug: "users",
  admin: { useAsTitle: "email" },
  auth: true,
  fields: [
    { name: "name", type: "text", label: { vi: "Tên", en: "Name" } },
    {
      name: "role",
      type: "select",
      defaultValue: "editor",
      options: [
        { label: { vi: "Chủ sở hữu", en: "Owner" }, value: "owner" },
        { label: { vi: "Biên tập", en: "Editor" }, value: "editor" },
      ],
    },
  ],
};
