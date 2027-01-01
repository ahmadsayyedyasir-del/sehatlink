// "See a doctor soon" or "routine", from simple written rules. Emergencies are decided
// before this. Pure. Not clinically reviewed.
import { all, matchesAny, words, type Combo } from "./match";
import { tokenise } from "./normalise";

const soon: Combo[] = [
  // Fever, vomiting and loose motions.
  all(words("fever*, bukhar, بخار, vomit*, ulti*, الٹی, diarrh*, loose motion*, motion lage, dast, دست")),
  // Strong, sudden or getting worse.
  all(
    words(
      "severe*, unbearable, worst, worse, worsening, sudden*, shadeed, achanak, barh raha, barh rahi, " +
        "شدید, اچانک, بڑھ رہا, بڑھ رہی",
    ),
  ),
  all(words("pain*, hurt*, dard, درد"), words("very, a lot, bohat, بہت")),
  // A fall or a twist.
  all(words("fell, fall, twisted, injur*, gira, giri, gir gaya, mur gaya, چوٹ, گرا, گری, گرنے, مڑ گیا")),
  // Things a doctor should look at without delay.
  all(
    words(
      "blood, khoon, خون, lump, gilti, گلٹی, yellow, peeli, پیلی, jaundice, یرقان, lost weight, losing weight, " +
        "wazan kam, وزن کم, mole",
    ),
  ),
  all(words("pregnan*, hamal, حمل, حاملہ")),
];

export function urgencyOf(text: string, options: { ageYears?: number; watched: boolean }): "soon" | "routine" {
  const { ageYears, watched } = options;
  // The very young, the old, and anyone who was asked the follow-up question.
  if (watched || (ageYears !== undefined && (ageYears < 5 || ageYears >= 65))) return "soon";
  return matchesAny(tokenise(text), soon) ? "soon" : "routine";
}
