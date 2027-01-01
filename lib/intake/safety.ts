// The safety check on intake text. Each answer is checked on its own, so words from two
// answers cannot combine. Pure: the second layer is passed in.
import { screen, type FollowUpAnswer } from "@/lib/triage/emergency";
import type { SignId } from "@/lib/triage/signs";

export type IntakeSafety = {
  /** False for self-harm text, support text and an open follow-up question. */
  save: boolean;
  crisis: boolean;
  support: boolean;
  emergency: boolean;
  followUp: SignId[] | null;
};

export function checkIntake(
  texts: string[],
  supports: (text: string) => boolean,
  options: { answer?: FollowUpAnswer; ageYears?: number } = {},
): IntakeSafety {
  const results = texts.map((text) => screen(text, options));
  const none = { save: false, crisis: false, support: false, emergency: false, followUp: null };
  if (results.some((result) => result.kind === "crisis")) return { ...none, crisis: true };

  const support = texts.some(supports);
  const emergency = results.some((result) => result.kind === "emergency");
  const signs = [...new Set(results.flatMap((result) => (result.kind === "followUp" ? result.signs : [])))];
  // An alert needs no further question.
  const followUp = !emergency && signs.length > 0 ? signs : null;
  return { ...none, support, emergency, followUp, save: !support && !followUp };
}
