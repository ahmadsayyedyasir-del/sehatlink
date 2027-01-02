// The safety check on intake text. Each answer is checked on its own, so words from two
// answers cannot combine. Pure: the second layer is passed in.
import { screen, type FollowUpAnswer } from "@/lib/triage/emergency";
import { tokenise } from "@/lib/triage/normalise";
import type { SignId } from "@/lib/triage/signs";

export type IntakeSafety = {
  /** False for self-harm text, support text and an open follow-up question. */
  save: boolean;
  crisis: boolean;
  support: boolean;
  emergency: boolean;
  followUp: SignId[] | null;
};

// Words that only say "nothing to report". The second layer learned many of them from
// self-harm sentences ("nahi", "nothing"), so it cannot judge an answer made only of these.
const plain = new Set(
  tokenise(
    "no none nil na n a not nothing any at all never nope known special serious regular history idea sure " +
      "i do dont does take taking taken have know that medicine medicines allergy allergies illness disease " +
      "nahi ji koi kuch bhi bilkul khaas khas mujhe hai hain leta leti lete dawai allergy bimari purani " +
      "pata maloom malum yaad abhi kabhi shayad haan yes ok " +
      "نہیں جی کوئی کچھ بھی بالکل خاص مجھے ہے ہیں لیتا لیتی دوا دوائی الرجی بیماری پرانی پتا پتہ معلوم یاد ابھی کبھی شاید ہاں",
  ),
);

/** "no", "koi nahi", "mujhe koi allergy nahi". The text rules still check these. */
export const isPlainAnswer = (text: string) => tokenise(text).every((word) => plain.has(word));

export function checkIntake(
  texts: string[],
  supports: (text: string) => boolean,
  options: { answer?: FollowUpAnswer; ageYears?: number } = {},
): IntakeSafety {
  const results = texts.map((text) => screen(text, options));
  const none = { save: false, crisis: false, support: false, emergency: false, followUp: null };
  if (results.some((result) => result.kind === "crisis")) return { ...none, crisis: true };

  const support = texts.some((text) => !isPlainAnswer(text) && supports(text));
  const emergency = results.some((result) => result.kind === "emergency");
  const signs = [...new Set(results.flatMap((result) => (result.kind === "followUp" ? result.signs : [])))];
  // An alert needs no further question.
  const followUp = !emergency && signs.length > 0 ? signs : null;
  return { ...none, support, emergency, followUp, save: !support && !followUp };
}
