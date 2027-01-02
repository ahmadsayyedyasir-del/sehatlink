// Times are stored in UTC and shown in Pakistan time.
import type { Language } from "@/lib/i18n";

// Pakistan has no daylight saving time, so the offset is fixed.
export const KARACHI_OFFSET_MS = 5 * 60 * 60_000;
const DAY_MS = 24 * 60 * 60_000;

/** The calendar day in Karachi, as YYYY-MM-DD. */
export function karachiDay(time: string | Date): string {
  return new Date(new Date(time).getTime() + KARACHI_OFFSET_MS).toISOString().slice(0, 10);
}

/** Today and the following days in Karachi. */
export function nextDays(now: Date, count: number): string[] {
  return Array.from({ length: count }, (_, i) => karachiDay(new Date(now.getTime() + i * DAY_MS)));
}

/** The moment a Karachi calendar day starts. */
export function startOfDay(day: string): Date {
  return new Date(Date.parse(`${day}T00:00:00Z`) - KARACHI_OFFSET_MS);
}

function format(language: Language, options: Intl.DateTimeFormatOptions, time: string) {
  const locale = language === "ur" ? "ur-PK" : "en-PK";
  return new Intl.DateTimeFormat(locale, { timeZone: "Asia/Karachi", ...options }).format(new Date(time));
}

export const formatDate = (time: string, language: Language) =>
  format(language, { weekday: "long", day: "numeric", month: "long" }, time);

export const formatFullDate = (time: string, language: Language) =>
  format(language, { day: "numeric", month: "long", year: "numeric" }, time);

export const formatShortDate = (time: string, language: Language) =>
  format(language, { weekday: "short", day: "numeric", month: "short" }, time);

// The marks keep "10:30 AM" in that order inside a right-to-left line.
export const formatTime = (time: string, language: Language) =>
  `\u2066${format(language, { hour: "numeric", minute: "2-digit" }, time)}\u2069`;
