import { NextResponse, type NextRequest } from "next/server";

/**
 * Cong dang nhap workspace cho ban demo: mot mat khau duy nhat trong bien
 * moi truong, cookie httpOnly.
 *
 * Phase 2 se thay bang auth cua Payload (co user, phan quyen, doi mat khau).
 * Cho phien ban mot nguoi dung thi cach nay du, va khong them dependency nao.
 */
export async function POST(request: NextRequest) {
  const form = await request.formData();
  const password = String(form.get("password") ?? "");
  const locale = String(form.get("locale") ?? "vi");
  const next = String(form.get("next") ?? `/${locale}/workspace`);

  const expected = process.env.WORKSPACE_PASSWORD ?? "demo";
  const origin = request.nextUrl.origin;

  if (password !== expected) {
    return NextResponse.redirect(`${origin}/${locale}/login?error=1`, { status: 303 });
  }

  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : `/${locale}/workspace`;
  const response = NextResponse.redirect(`${origin}${safeNext}`, { status: 303 });

  response.cookies.set("ws_session", "1", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  return response;
}

export async function DELETE(request: NextRequest) {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete("ws_session");
  return response;
}
