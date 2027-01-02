// The health record as one list. Pure.
import { z } from "zod";
import { specialtyIds } from "@/lib/doctors/values";

const resultsSchema = z.array(z.object({ id: z.enum(specialtyIds) }));

export type StoredCheck = {
  id: string;
  createdAt: string;
  text: string;
  kind: "emergency" | "suggestion" | "unclear" | "unsupported";
  results: unknown;
};

/** The specialties a saved check suggested, or null when the stored value is not readable. */
export function suggestedIds(results: unknown): string[] | null {
  const parsed = resultsSchema.safeParse(results);
  return parsed.success ? parsed.data.map((result) => result.id) : null;
}

export type Entry<T> =
  | { type: "visit"; at: string; visit: T }
  | { type: "check"; at: string; check: StoredCheck };

/** Completed visits and saved checks, newest first. */
export function historyEntries<T extends { status: string; startsAt: string }>(
  visits: T[],
  checks: StoredCheck[],
): Entry<T>[] {
  const entries: Entry<T>[] = [
    ...visits
      .filter((visit) => visit.status === "completed")
      .map((visit) => ({ type: "visit" as const, at: visit.startsAt, visit })),
    ...checks.map((check) => ({ type: "check" as const, at: check.createdAt, check })),
  ];
  return entries.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}
