// The intake form: common questions, then three for the doctor's specialty.
// No question asks for a dose.
import type { SpecialtyId } from "@/lib/doctors/values";

export const ANSWER_MAX = 500;

export const choices = {
  since: ["today", "days", "weeks", "longer"],
  severity: ["mild", "moderate", "severe"],
  yesNo: ["yes", "no"],
} as const;

export type QuestionType = "text" | keyof typeof choices;

const common = [
  ["complaint", "text"],
  ["since", "since"],
  ["severity", "severity"],
  ["medicines", "text"],
  ["allergies", "text"],
  ["conditions", "text"],
] as const;

const bySpecialty = {
  "general-physician": [["fever", "yesNo"], ["appetiteWeight", "yesNo"], ["happenedBefore", "yesNo"]],
  cardiology: [["worseWalking", "yesNo"], ["palpitations", "yesNo"], ["pressureSugar", "yesNo"]],
  dermatology: [["skinWhere", "text"], ["itchOrHurt", "yesNo"], ["newProduct", "yesNo"]],
  gastroenterology: [["foodRelated", "yesNo"], ["vomitingMotions", "yesNo"], ["stoolColour", "yesNo"]],
  orthopedics: [["jointPart", "text"], ["fallInjury", "yesNo"], ["movementRest", "text"]],
  ent: [["entSide", "text"], ["hearing", "yesNo"], ["noseThroat", "yesNo"]],
  ophthalmology: [["whichEye", "text"], ["sightChange", "yesNo"], ["redness", "yesNo"]],
  neurology: [["howOften", "text"], ["numbness", "yesNo"], ["sleep", "yesNo"]],
  gynecology: [["lastPeriod", "text"], ["pregnant", "yesNo"], ["regularPeriods", "yesNo"]],
  pediatrics: [["childAge", "text"], ["feeding", "yesNo"], ["vaccines", "yesNo"]],
} as const satisfies Record<SpecialtyId, readonly (readonly [string, QuestionType])[]>;

export type QuestionId = (typeof common)[number][0] | (typeof bySpecialty)[SpecialtyId][number][0];
export type Question = { id: QuestionId; type: QuestionType };

const toQuestion = ([id, type]: readonly [QuestionId, QuestionType]): Question => ({ id, type });

export function questionsFor(specialtyId: string): Question[] {
  const own = Object.hasOwn(bySpecialty, specialtyId) ? bySpecialty[specialtyId as SpecialtyId] : [];
  return [...common, ...own].map(toQuestion);
}

/** Every question once, in the order a summary lists them. */
export const allQuestions: Question[] = [...common, ...Object.values(bySpecialty).flat()].map(toQuestion);

export type Answers = Partial<Record<QuestionId, string>>;
