// Turns the classifier's scores into what the patient is shown. Pure.
import type { Score } from "./classifier";

export type Sex = "female" | "male";

const SHOWN = 3;
const CHILD_UNDER = 14;

function first(list: Score[], id: string): Score[] {
  const wanted = list.find((score) => score.id === id);
  return wanted ? [wanted, ...list.filter((score) => score !== wanted)] : list;
}

/**
 * Low confidence puts General Physician first. A child under 14 gets Pediatrics first,
 * so an unclear result for a child reads Pediatrics, then General Physician.
 */
export function arrange(
  scores: Score[],
  options: { threshold: number; ageYears?: number; sex?: Sex },
): { kind: "suggestion" | "unclear"; specialties: Score[] } {
  // A gynaecologist is not offered to a male patient.
  let list = options.sex === "male" ? scores.filter((score) => score.id !== "gynecology") : scores;
  const kind = list[0].confidence < options.threshold ? "unclear" : "suggestion";
  if (kind === "unclear") list = first(list, "general-physician");
  if (options.ageYears !== undefined && options.ageYears < CHILD_UNDER) list = first(list, "pediatrics");
  return { kind, specialties: list.slice(0, SHOWN) };
}
