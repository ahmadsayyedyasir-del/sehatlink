import type { Metadata } from "next";
import { Inter, Noto_Nastaliq_Urdu } from "next/font/google";
import { LanguageProvider } from "@/components/LanguageProvider";
import { SiteHeader } from "@/components/SiteHeader";
import { direction } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", adjustFontFallback: false });
const nastaliq = Noto_Nastaliq_Urdu({ subsets: ["arabic"], variable: "--font-nastaliq" });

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
