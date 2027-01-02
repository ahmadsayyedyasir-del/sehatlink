// One file per feature holds both languages. A new feature adds one line to each object below.
import { admin } from "./admin";
import { auth } from "./auth";
import { booking } from "./booking";
import { common } from "./common";
import { dashboard } from "./dashboard";
import { doctors } from "./doctors";
import { history } from "./history";
import { intake } from "./intake";
import { record } from "./record";
import { reminders } from "./reminders";
import { symptoms } from "./symptoms";

export const languages = ["en", "ur"] as const;
export type Language = (typeof languages)[number];

export const LANGUAGE_COOKIE = "lang";

export const dictionaries = {
  en: { common: common.en, auth: auth.en, dashboard: dashboard.en, doctors: doctors.en, booking: booking.en, symptoms: symptoms.en, intake: intake.en, record: record.en, admin: admin.en, reminders: reminders.en, history: history.en },
  ur: { common: common.ur, auth: auth.ur, dashboard: dashboard.ur, doctors: doctors.ur, booking: booking.ur, symptoms: symptoms.ur, intake: intake.ur, record: record.ur, admin: admin.ur, reminders: reminders.ur, history: history.ur },
};

export type Dictionary = (typeof dictionaries)["en"];

/** English unless the value is a language we support. */
export function parseLanguage(value: unknown): Language {
  return languages.find((language) => language === value) ?? "en";
}

export function direction(language: Language): "ltr" | "rtl" {
  return language === "ur" ? "rtl" : "ltr";
}

export function nameOf(language: Language, value: { nameEn: string; nameUr: string }): string {
  return language === "ur" ? value.nameUr : value.nameEn;
}

/** Puts a value into a "{name}" place in a string. */
export function fill(text: string, name: string, value: string | number): string {
  return text.replace(`{${name}}`, String(value));
}
