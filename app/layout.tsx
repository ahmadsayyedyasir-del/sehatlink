import type { Metadata } from "next";
import localFont from "next/font/local";
import { LanguageProvider } from "@/components/LanguageProvider";
import { SiteHeader } from "@/components/SiteHeader";
import { direction } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import "./globals.css";

// The font files are in the project, so no page and no build needs an outside server.
const inter = localFont({
  src: "./fonts/inter-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-inter",
  // The fallback font it would add has Urdu letters, which would replace Nastaliq.
  adjustFontFallback: false,
});
const nastaliq = localFont({
  src: "./fonts/noto-nastaliq-urdu-arabic-wght-normal.woff2",
  weight: "400 700",
  variable: "--font-nastaliq",
  adjustFontFallback: false,
});

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.common.appName, description: t.common.homeTagline };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { language } = await getI18n();
  return (
    <html lang={language} dir={direction(language)} className={`${inter.variable} ${nastaliq.variable}`}>
      <body>
        <LanguageProvider language={language}>
          <SiteHeader language={language} />
          <main className="mx-auto max-w-4xl px-4 py-8">{children}</main>
        </LanguageProvider>
      </body>
    </html>
  );
}
