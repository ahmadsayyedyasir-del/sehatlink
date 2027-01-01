export type VisitStatus = "booked" | "cancelled" | "completed" | "missed";
export type VisitState = "upcoming" | "awaiting" | "cancelled" | "completed" | "missed";

type Timed = { status: VisitStatus; startsAt: string };

export function visitState({ status, startsAt }: Timed, now: Date): VisitState {
  if (status !== "booked") return status;
  return Date.parse(startsAt) > now.getTime() ? "upcoming" : "awaiting";
}

/** Upcoming visits soonest first, all others newest first. */
export function splitVisits<T extends Timed>(visits: T[], now: Date) {
  const byTime = (a: T, b: T) => Date.parse(a.startsAt) - Date.parse(b.startsAt);
  return {
    upcoming: visits.filter((v) => visitState(v, now) === "upcoming").sort(byTime),
    past: visits.filter((v) => visitState(v, now) !== "upcoming").sort((a, b) => byTime(b, a)),
  };
}
