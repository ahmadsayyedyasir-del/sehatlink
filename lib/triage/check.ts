// One symptom check from start to end. The classifier and the saving are passed in, so this
// can be tested without a model or a database.
import type { Score } from "./classifier";
import { screen, type FollowUpAnswer } from "./emergency";
import { detectLanguage, type TextLanguage } from "./language";
import { arrange, type Sex } from "./results";
import type { SignId } from "./signs";
import { isUnsupported } from "./unsupported";
import { urgencyOf } from "./urgency";

export type CheckInput = {
  text: string;
  ageYears?: number;
  sex?: Sex;
  consent: boolean;
  answer?: FollowUpAnswer;
};

export type Kind = "emergency" | "crisis" | "suggestion" | "unclear" | "unsupported";
export type Urgency = "emergency" | "soon" | "routine";

export type CheckResult = {
  kind: Kind;
  urgency: Urgency | null;
  matchedRules: string[];
  specialties: { id: string; confidence: number; icd10Chapter: string }[];
  checkId: string | null;
  modelVersion: string | null;
  followUp: { signs: SignId[] } | null;
};

export type SavedCheck = {
  text: string;
  language: TextLanguage;
  ageYears?: number;
  kind: Exclude<Kind, "crisis">;
  matchedRules: string[];
  urgency: Urgency | null;
  results: CheckResult["specialties"];
  modelVersion: string | null;
};

export type Classifier = {
  modelVersion: string;
  unclearThreshold: number;
  chapters: Record<string, string>;
  score: (text: string) => Promise<Score[]>;
};

export type Dependencies = {
  classifier: () => Promise<Classifier>;
  /** Only given for a signed-in patient. */
  save?: (check: SavedCheck) => Promise<string>;
};

const empty = { urgency: null, matchedRules: [], specialties: [], checkId: null, modelVersion: null, followUp: null };

async function decide(input: CheckInput, dependencies: Dependencies): Promise<CheckResult> {
  const { text, ageYears, sex, answer } = input;
  const screening = screen(text, { ageYears, answer });
  if (screening.kind === "crisis") return { ...empty, kind: "crisis", urgency: "emergency" };
  if (screening.kind === "emergency") {
    return { ...empty, kind: "emergency", urgency: "emergency", matchedRules: screening.matchedRules };
  }
  if (screening.kind === "followUp") return { ...empty, kind: "unclear", followUp: { signs: screening.signs } };
  if (isUnsupported(text)) return { ...empty, kind: "unsupported" };

  // The model is only loaded here, so an alert never waits for it or fails with it.
  const classifier = await dependencies.classifier();
  const { kind, specialties } = arrange(await classifier.score(text), {
    threshold: classifier.unclearThreshold,
    ageYears,
    sex,
  });
  return {
    ...empty,
    kind,
    urgency: urgencyOf(text, { ageYears, watched: screening.watched.length > 0 }),
    specialties: specialties.map(({ id, confidence }) => ({
      id,
      confidence: Number(confidence.toFixed(3)),
      icd10Chapter: classifier.chapters[id],
    })),
    modelVersion: classifier.modelVersion,
  };
}

export async function runCheck(input: CheckInput, dependencies: Dependencies): Promise<CheckResult> {
  const result = await decide(input, dependencies);
  // Never without consent, never for self-harm, and not before the follow-up is answered.
  if (!input.consent || !dependencies.save || result.kind === "crisis" || result.followUp) return result;
  try {
    const checkId = await dependencies.save({
      text: input.text,
      language: detectLanguage(input.text),
      ageYears: input.ageYears,
      kind: result.kind,
      matchedRules: result.matchedRules,
      urgency: result.urgency,
      results: result.specialties,
      modelVersion: result.modelVersion,
    });
    return { ...result, checkId };
  } catch {
    // The advice matters more than the record of it. Nothing is logged: it would hold the text.
    return result;
  }
}
