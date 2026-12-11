// Next.js 16 doi ten middleware.ts -> proxy.ts.
// Moi huong dan next-intl cu viet "middleware.ts" deu can doi sang file nay.
import createMiddleware from "next-intl/middleware";
import { routing } from "./src/i18n/routing";

export default createMiddleware(routing);

export const config = {
  matcher: ["/", "/(vi|en)/:path*", "/((?!_next|_vercel|api|.*\\..*).*)"],
};
