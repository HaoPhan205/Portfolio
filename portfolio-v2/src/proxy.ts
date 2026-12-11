// Next.js 16 doi ten middleware.ts -> proxy.ts.
// Moi huong dan next-intl cu viet "middleware.ts" deu can doi sang file nay.
import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";

const handleI18n = createMiddleware(routing);

const WORKSPACE = /^\/(vi|en)\/workspace(\/|$)/;

export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Workspace nam sau dang nhap. Trang cong khai khong bi anh huong.
  if (WORKSPACE.test(pathname) && !request.cookies.get("ws_session")) {
    const locale = pathname.split("/")[1];
    const url = request.nextUrl.clone();
    url.pathname = `/${locale}/login`;
    url.search = `?next=${encodeURIComponent(pathname)}`;
    return NextResponse.redirect(url);
  }

  return handleI18n(request);
}

export const config = {
  matcher: ["/", "/(vi|en)/:path*", "/((?!_next|_vercel|api|admin|.*\\..*).*)"],
};
