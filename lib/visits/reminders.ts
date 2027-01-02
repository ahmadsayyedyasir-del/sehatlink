// What a patient should be reminded of. Pure: no database and no network. Days are Pakistan days.
import { karachiDay, startOfDay } from "@/lib/time";

const HOUR_MS = 60 * 60_000;
const DAY_MS = 24 * HOUR_MS;
const VISIT_HOURS = 48;
// A follow-up date is shown from three days before it until thirty days after it.
const DAYS_AHEAD = 3;
const DAYS_PAST = 30;

type Visit = {
  id: string;
  status: "booked" | "cancelled" | "completed" | "missed";
  startsAt: string;
  doctor: { id: string };
};

export type Reminder<T extends Visit> =
  | { kind: "visit"; visit: T; intakeMissing: boolean }
  | { kind: "followUp"; visit: T; date: string; passed: boolean };

const dayNumber = (day: string) => Date.parse(`${day}T00:00:00Z`) / DAY_MS;

/** Soonest first. */
export function buildReminders<T extends Visit>(
  visits: T[],
  notes: ReadonlyMap<string, { followUpDate: string | null }>,
  answered: ReadonlySet<string>,
  now: Date,
): Reminder<T>[] {
  const today = karachiDay(now);
  const found: { at: number; reminder: Reminder<T> }[] = [];

  for (const visit of visits) {
    const start = Date.parse(visit.startsAt);
    const wait = start - now.getTime();
    if (visit.status === "booked" && wait > 0 && wait <= VISIT_HOURS * HOUR_MS) {
      found.push({ at: start, reminder: { kind: "visit", visit, intakeMissing: !answered.has(visit.id) } });
    }

    const date = visit.status === "completed" ? notes.get(visit.id)?.followUpDate : null;
    if (!date) continue;
    const ahead = dayNumber(date) - dayNumber(today);
    if (ahead > DAYS_AHEAD || ahead < -DAYS_PAST) continue;
    // A later visit with the same doctor, booked or done, is the follow-up.
    const followed = visits.some(
      (other) =>
        other.doctor.id === visit.doctor.id &&
        (other.status === "booked" || other.status === "completed") &&
        Date.parse(other.startsAt) > start,
    );
    if (!followed) {
      found.push({ at: startOfDay(date).getTime(), reminder: { kind: "followUp", visit, date, passed: ahead < 0 } });
    }
  }
  return found.sort((a, b) => a.at - b.at).map((item) => item.reminder);
}
