// The days a patient can pick from, and which one is open. Pure.
import { karachiDay, nextDays, startOfDay } from "@/lib/time";

const DAY_COUNT = 14;

export function bookingWindow(now: Date): { days: string[]; end: Date } {
  const days = nextDays(now, DAY_COUNT);
  return { days, end: new Date(startOfDay(days[days.length - 1]).getTime() + 24 * 60 * 60_000) };
}

/** The chosen time's day, else the day asked for, else the first day with a free time. */
export function openDay(
  days: string[],
  slots: { startsAt: string }[],
  selected: { startsAt: string } | undefined,
  asked: unknown,
): string {
  if (selected) return karachiDay(selected.startsAt);
  return days.find((value) => value === asked) ?? (slots[0] ? karachiDay(slots[0].startsAt) : days[0]);
}
