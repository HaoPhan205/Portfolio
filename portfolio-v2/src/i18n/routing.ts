import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["vi", "en"],
  defaultLocale: "vi",
  // "always": /vi va /en deu co tien to -> hreflang va sitemap theo locale ro rang
  localePrefix: "always",
});
