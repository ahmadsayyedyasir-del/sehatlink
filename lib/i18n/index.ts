// One file per feature holds both languages. A new feature adds one line to each object below.
import { auth } from "./auth";
import { common } from "./common";
import { dashboard } from "./dashboard";

export const languages = ["en", "ur"] as const;
export type Language = (typeof languages)[number];

export const LANGUAGE_COOKIE = "lang";

export const dictionaries = {
  en: { common: common.en, auth: auth.en, dashboard: dashboard.en },
  ur: { common: common.ur, auth: auth.ur, dashboard: dashboard.ur },
};

export type Dictionary = (typeof dictionaries)["en"];

/** English unless the value is a language we support. */
export function parseLanguage(value: unknown): Language {
  return languages.find((language) => language === value) ?? "en";
}

export function direction(language: Language): "ltr" | "rtl" {
  return language === "ur" ? "rtl" : "ltr";
}
