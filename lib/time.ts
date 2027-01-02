// Times are stored in UTC and shown in Pakistan time.
import type { Language } from "@/lib/i18n";
import { urduDayPart } from "./i18n/day-parts";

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

// The marks keep the two parts of a time in their order inside a line of either direction.
export function formatTime(time: string, language: Language): string {
  if (language !== "ur") return `\u2066${format(language, { hour: "numeric", minute: "2-digit" }, time)}\u2069`;

  const local = new Date(new Date(time).getTime() + KARACHI_OFFSET_MS);
  const hour = local.getUTCHours();
  const minutes = String(local.getUTCMinutes()).padStart(2, "0");
  // Right to left, so the word is read first: "شام 5:30".
  return `\u2067${urduDayPart(hour)} ${hour % 12 || 12}:${minutes}\u2069`;
}
