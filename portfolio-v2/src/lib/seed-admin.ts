import type { Payload } from "payload";

/**
 * Tao tai khoan owner tu bien moi truong khi bang users con rong.
 *
 * Tren server, trang /login cho bat ky ai tao owner neu chua co tai khoan nao.
 * Dat ADMIN_EMAIL + ADMIN_PASSWORD tren Vercel thi owner duoc tao ngay lan khoi
 * dong dau tien, khong de lo khoang trong do. Da co user thi khong lam gi, nen
 * doi mat khau sau do khong bi ghi de.
 */
export async function seedAdmin(payload: Payload) {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) return;

  try {
    const { totalDocs } = await payload.count({ collection: "users", overrideAccess: true });
    if (totalDocs > 0) return;

    if (password.length < 10) {
      payload.logger.error("[seed] ADMIN_PASSWORD can it nhat 10 ky tu. Bo qua tao owner.");
      return;
    }

    await payload.create({
      collection: "users",
      overrideAccess: true,
      data: {
        email,
        password,
        name: process.env.ADMIN_NAME?.trim() || "Admin",
        role: "owner",
        status: "active",
      },
    });
    payload.logger.info(`[seed] Da tao owner ${email}.`);
  } catch (err) {
    // Bang chua co (chua chay migration) hoac hai instance cung tao: khong lam sap app.
    payload.logger.error({ err }, "[seed] Khong tao duoc owner");
  }
}
