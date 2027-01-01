"use client";

import { createContext, useContext } from "react";
import { dictionaries, type Language } from "@/lib/i18n";

const LanguageContext = createContext<Language>("en");

export function LanguageProvider({ language, children }: { language: Language; children: React.ReactNode }) {
  return <LanguageContext value={language}>{children}</LanguageContext>;
}

/** For client components. Server components use getI18n(). */
export function useDictionary() {
  return dictionaries[useContext(LanguageContext)];
}

export function useLanguage() {
  return useContext(LanguageContext);
}
