import type { MetadataRoute } from "next";

/**
 * PWA: cai duoc len macOS va iPhone nhu app that.
 * Cac cong cu tinh toan chay hoan toan tren may nen van dung duoc khi mat mang.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Eric Phan — portfolio & workspace",
    short_name: "Eric Phan",
    description:
      "Portfolio và bộ công cụ cho việc dựng phim, quay, chụp và làm web.",
    start_url: "/vi/workspace",
    scope: "/",
    display: "standalone",
    background_color: "#0b1113",
    theme_color: "#0b1113",
    orientation: "any",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
}
