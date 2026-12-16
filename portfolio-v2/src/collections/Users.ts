import { APIError, type Access, type CollectionConfig } from "payload";
import { isOwner, isStaff, ownerField, ownerOnly } from "@/access";
import { SESSION_SECONDS, toStatus } from "@/lib/auth-config";

/**
 * Tai khoan dung chung cho /admin va workspace.
 *
 *   owner  — toan quyen, duyet va quan ly tai khoan
 *   editor — dung cong cu + sua noi dung trong /admin
 *   member — chi dung cong cu. Nguoi tu dang ky o /register nhan vai tro nay
 *
 * Trang thai: pending (cho duyet) -> active -> suspended (bi khoa).
 * Chi active moi dang nhap duoc, ca o workspace lan /admin.
 * Tai khoan dau tien tu dong la owner + active.
 */

/** Nem ra khi mat khau DUNG nhung tai khoan chua duoc phep vao. */
export class AccountStatusError extends APIError {
  constructor(status: "pending" | "suspended") {
    super(
      status === "pending" ? "Tài khoản đang chờ duyệt." : "Tài khoản đã bị khoá.",
      403,
      undefined,
      true,
    );
    this.name = status === "pending" ? "AccountPending" : "AccountSuspended";
  }
}

// Editor/member chi khop dung ban ghi cua chinh minh.
// (So voi req.user.id, KHONG phai id cua ban ghi dang bi sua.)
const ownerOrSelf: Access = ({ req }) => {
  if (!req.user) return false;
  if (isOwner(req.user)) return true;
  return { id: { equals: req.user.id } };
};

export const Users: CollectionConfig = {
  slug: "users",
  labels: {
    singular: { vi: "Tài khoản", en: "Account" },
    plural: { vi: "Tài khoản", en: "Accounts" },
  },
  admin: {
    useAsTitle: "email",
    defaultColumns: ["email", "name", "role", "status", "createdAt"],
  },
  auth: {
    tokenExpiration: SESSION_SECONDS,
    // Sai 5 lan -> khoa 15 phut. Payload dem va mo khoa tu dong.
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
    // Moi lan dang nhap la mot session trong DB -> dang xuat / khoa tai
    // khoan la thu hoi that, khong chi xoa cookie.
    useSessions: true,
    cookies: {
      sameSite: "Lax",
      secure: process.env.NODE_ENV === "production",
    },
  },
  access: {
    // Member khong vao duoc /admin; chi owner/editor dang active.
    admin: ({ req }) => isStaff(req.user),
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
        if (totalDocs === 0) return { ...data, role: "owner", status: "active" };
        return data;
      },
    ],
    // Chay SAU khi mat khau da dung -> nguoi doan sai mat khau khong biet
    // duoc email nao dang cho duyet.
    beforeLogin: [
      ({ user }) => {
        const status = toStatus((user as { status?: unknown }).status);
        if (status !== "active") throw new AccountStatusError(status);
        return user;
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
      defaultValue: "member",
      saveToJWT: true,
      label: { vi: "Vai trò", en: "Role" },
      access: { create: ownerField, update: ownerField },
      options: [
        { label: { vi: "Chủ sở hữu", en: "Owner" }, value: "owner" },
        { label: { vi: "Biên tập", en: "Editor" }, value: "editor" },
        { label: { vi: "Thành viên", en: "Member" }, value: "member" },
      ],
      admin: { position: "sidebar" },
    },
    {
      name: "status",
      type: "select",
      defaultValue: "active",
      label: { vi: "Trạng thái", en: "Status" },
      access: { create: ownerField, update: ownerField },
      options: [
        { label: { vi: "Chờ duyệt", en: "Pending" }, value: "pending" },
        { label: { vi: "Hoạt động", en: "Active" }, value: "active" },
        { label: { vi: "Đã khoá", en: "Suspended" }, value: "suspended" },
      ],
      admin: { position: "sidebar" },
    },
    {
      name: "note",
      type: "textarea",
      label: { vi: "Lời nhắn khi đăng ký", en: "Sign-up note" },
      access: { update: ownerField },
      admin: { position: "sidebar", readOnly: true },
    },
  ],
};
