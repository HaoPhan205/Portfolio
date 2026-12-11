import type { Access, CollectionConfig, FieldAccess } from "payload";
import { SESSION_SECONDS } from "@/lib/auth-config";

/**
 * Tai khoan dung chung cho /admin va workspace.
 *
 * - owner: toan quyen, quan ly tai khoan khac
 * - editor: vao workspace va admin, chi sua duoc tai khoan cua chinh minh
 *
 * Tai khoan dau tien (tao o /admin/create-first-user) tu dong la owner.
 */
const isOwner = (user: unknown) => (user as { role?: string } | null)?.role === "owner";

const ownerOnly: Access = ({ req }) => isOwner(req.user);
// Tra ve dieu kien where: editor chi khop dung ban ghi cua chinh minh.
// (Luu y: phai so voi req.user.id, KHONG phai id cua ban ghi dang bi sua.)
const ownerOrSelf: Access = ({ req }) => {
  if (!req.user) return false;
  if (isOwner(req.user)) return true;
  return { id: { equals: req.user.id } };
};
const ownerField: FieldAccess = ({ req }) => isOwner(req.user);

export const Users: CollectionConfig = {
  slug: "users",
  admin: { useAsTitle: "email", defaultColumns: ["email", "name", "role"] },
  auth: {
    tokenExpiration: SESSION_SECONDS,
    // Sai 5 lan -> khoa 15 phut. Payload dem va mo khoa tu dong.
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
    // Moi lan dang nhap la mot session luu trong DB -> dang xuat la thu hoi
    // that, khong chi xoa cookie. Day cung la danh sach "thiet bi" trong
    // trang Tai khoan.
    useSessions: true,
    cookies: {
      sameSite: "Lax",
      secure: process.env.NODE_ENV === "production",
    },
  },
  access: {
    read: ({ req }) => Boolean(req.user),
    create: ownerOnly,
    update: ownerOrSelf,
    delete: ownerOnly,
  },
  hooks: {
    beforeChange: [
      async ({ data, operation, req }) => {
        if (operation !== "create") return data;
        const { totalDocs } = await req.payload.count({ collection: "users", req });
        if (totalDocs === 0) return { ...data, role: "owner" };
        return data;
      },
    ],
  },
  fields: [
    {
      name: "name",
      type: "text",
      label: { vi: "Tên", en: "Name" },
      // Dua vao JWT de proxy dat ten hien thi ma khong can doc DB.
      saveToJWT: true,
    },
    {
      name: "role",
      type: "select",
      defaultValue: "editor",
      saveToJWT: true,
      access: { create: ownerField, update: ownerField },
      options: [
        { label: { vi: "Chủ sở hữu", en: "Owner" }, value: "owner" },
        { label: { vi: "Biên tập", en: "Editor" }, value: "editor" },
      ],
    },
  ],
};
