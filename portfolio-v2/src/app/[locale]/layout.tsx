import type { Metadata } from "next";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import "@fontsource/be-vietnam-pro/latin-400.css";
import "@fontsource/be-vietnam-pro/vietnamese-400.css";
import "@fontsource/be-vietnam-pro/latin-500.css";
import "@fontsource/be-vietnam-pro/vietnamese-500.css";
import "@fontsource/be-vietnam-pro/latin-700.css";
import "@fontsource/be-vietnam-pro/vietnamese-700.css";
import "../globals.css";

/**
 * Font self-host hoan toan tu goi npm @fontsource/be-vietnam-pro.
 *
 * Vi sao khong dung next/font/google: next/font tai font tu Google luc BUILD,
 * nen may build phai vao duoc fonts.googleapis.com. Cach nay khong can mang
 * luc build, va khong co request nao sang Google luc chay.
 *
 * Moi file CSS duoi day mang unicode-range rieng, nen trinh duyet chi tai
 * subset no that su can. Dung luong thuc te mot weight:
 *   latin 20 KB + vietnamese 11 KB = 31 KB
 * Trang tieng Viet dung ca hai subset, vi chu cai ASCII nam o subset latin
 * con cac chu co dau nam o subset vietnamese.
 */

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
    <html lang={locale} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
