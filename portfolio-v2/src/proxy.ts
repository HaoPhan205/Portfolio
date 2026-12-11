// Next.js 16 doi ten middleware.ts -> proxy.ts.
// Moi huong dan next-intl cu viet "middleware.ts" deu can doi sang file nay.
import createMiddleware from "next-intl/middleware";
import { jwtVerify } from "jose";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";
import { AUTH_COOKIE, HINT_COOKIE, PAYLOAD_SECRET } from "./lib/auth-config";

const handleI18n = createMiddleware(routing);

const WORKSPACE = /^\/(vi|en)\/workspace(\/|$)/;

/**
 * Payload ky JWT bang HS256 voi khoa = sha256(PAYLOAD_SECRET) dang hex, lay
 * 32 ky tu dau (xem payload/dist/index.js). Tinh lai y het o day.
 */
let keyPromise: Promise<Uint8Array> | null = null;
function signingKey() {
  keyPromise ??= crypto.subtle
    .digest("SHA-256", new TextEncoder().encode(PAYLOAD_SECRET))
    .then((buf) => {
      const hex = Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
      return new TextEncoder().encode(hex.slice(0, 32));
    });
  return keyPromise;
}

type Claims = { email?: string; name?: string; collection?: string };

/**
 * Lop 1: xac minh chu ky + han dung. Re (khong cham DB), chan duoc cookie
 * tu che. Lop 2 nam trong layout workspace (getSessionUser) va kiem them
 * session co bi thu hoi trong DB chua.
 */
async function readToken(request: NextRequest): Promise<Claims | null> {
  const token = request.cookies.get(AUTH_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, await signingKey(), { algorithms: ["HS256"] });
    return payload.collection === "users" ? (payload as Claims) : null;
  } catch {
    return null;
  }
}

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const claims = await readToken(request);
  const locale = pathname.split("/")[1];

  let response: NextResponse;
  if (WORKSPACE.test(pathname) && !claims) {
    const url = request.nextUrl.clone();
    url.pathname = `/${locale}/login`;
    url.search = `?next=${encodeURIComponent(pathname + request.nextUrl.search)}`;
    response = NextResponse.redirect(url);
  } else {
    // Khong tu chuyen /login -> workspace o day: JWT co the con chu ky dung
    // nhung session da bi thu hoi, se thanh vong lap voi layout workspace.
    // Trang login tu kiem day du (co tra DB) roi moi chuyen.
    response = handleI18n(request);
  }

  // Giu cookie goi y khop voi phien that: dang nhap tu /admin cung hien chip,
  // phien het han thi chip bien mat.
  const hint = request.cookies.get(HINT_COOKIE)?.value;
  if (claims) {
    // Next tu encode gia tri cookie, khong encode them lan nua.
    const name = claims.name || (claims.email ?? "").split("@")[0];
    if (hint !== name) {
      response.cookies.set(HINT_COOKIE, name, {
        httpOnly: false,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
      });
    }
  } else if (hint) {
    response.cookies.delete(HINT_COOKIE);
  }

  return response;
}

export const config = {
  matcher: ["/", "/(vi|en)/:path*", "/((?!_next|_vercel|api|admin|.*\\..*).*)"],
};
