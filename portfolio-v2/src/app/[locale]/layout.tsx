import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import "../globals.css";

/**
 * subsets vietnamese + latin la diem quan trong nhat o day:
 * bo dau tieng Viet lam so glyph phinh len, khong subset thi file font
 * de vuot 150 KB. next/font self-host nen khong co request sang Google.
 */
const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "700"],
  display: "swap",
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "Eric Phan — Frontend developer, dựng phim, quay",
  description:
    "Phan Văn Hảo (Eric Phan) — frontend developer ở TP. Hồ Chí Minh, quay và dựng cho thương hiệu và sự kiện.",
  alternates: {
    languages: { vi: "/vi", en: "/en" },
  },
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

// Dat class theme TRUOC khi ve -> khong nhay trang mot nhip khi vao o che do toi.
// Ban production nen doc tu cookie de server render dung class ngay tu dau.
const themeScript = `
(function(){try{var s=localStorage.getItem('theme');
var d=s?s==='dark':true;
if(d)document.documentElement.classList.add('dark');}catch(e){
document.documentElement.classList.add('dark');}})();
`;

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);

  return (
    <html lang={locale} className={beVietnamPro.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-[family-name:var(--font-sans)]">
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
