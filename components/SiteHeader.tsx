import Link from "next/link";
import { dictionaries, type Language } from "@/lib/i18n";
import { LanguageSwitch } from "./LanguageSwitch";

export function SiteHeader({ language }: { language: Language }) {
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <Link href="/" className="text-xl font-semibold text-primary">
          {dictionaries[language].appName}
        </Link>
        <LanguageSwitch current={language} />
      </div>
    </header>
  );
}
