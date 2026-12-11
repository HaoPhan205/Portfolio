import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  images: {
    // AVIF truoc, WebP du phong — xem README phan ngan sach tai
    formats: ["image/avif", "image/webp"],
  },
};

export default withNextIntl(nextConfig);
