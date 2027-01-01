import { en, type Dictionary } from "./en";
import { ur } from "./ur";

export const languages = ["en", "ur"] as const;
export type Language = (typeof languages)[number];

export const LANGUAGE_COOKIE = "lang";

export const dictionaries: Record<Language, Dictionary> = { en, ur };

/** English unless the value is a language we support. */
export function parseLanguage(value: unknown): Language {
  return languages.find((language) => language === value) ?? "en";
}

export function direction(language: Language): "ltr" | "rtl" {
  return language === "ur" ? "rtl" : "ltr";
}
