// The second safety layer, after the tick list. Pure: no database and no network.
import { matches, matchesAny, positions, words, all, type Combo } from "./match";
import { tokenise } from "./normalise";
import { childRules, harmless, lostVoice, oldBreak, selfHarm, signRules } from "./rules";
import { signIds, type SignId } from "./signs";

export type FollowUpAnswer = "yes" | "no" | "not_sure";

export type Screening =
  | { kind: "crisis" }
  | { kind: "emergency"; matchedRules: string[] }
  | { kind: "followUp"; signs: SignId[] }
  | { kind: "clear"; watched: SignId[] };

/** Blanks out the harmless phrases, so the other words keep their places. */
function withoutHarmless(tokens: string[]): string[] {
  const result = [...tokens];
  // Some words are harmless only beside another one.
  const has = (group: Parameters<typeof positions>[1]) => positions(tokens, group).length > 0;
  const phrases = [
    ...(has(lostVoice.when) ? lostVoice.ignore : []),
    ...(has(oldBreak.when) && !has(oldBreak.unless) ? oldBreak.ignore : []),
  ];
  for (const phrase of [...harmless, ...phrases]) {
    for (const start of positions(tokens, [phrase])) {
      for (let i = 0; i < phrase.length; i++) result[start + i] = "_";
    }
  }
  return result;
}

const numberWords = new Map(
  [
    ["1", "one", "ek", "aik", "ایک"],
    ["2", "two", "do", "دو"],
    ["3", "three", "teen", "تین"],
    ["4", "four", "char", "چار"],
    ["5", "five", "panch", "پانچ"],
    ["6", "six", "che", "chay", "چھ"],
    ["7", "seven", "sat", "saat", "سات"],
    ["8", "eight", "ath", "aath", "آٹھ"],
    ["10", "ten", "das", "دس"],
  ].flatMap(([digit, ...names]) => names.map((name) => [tokenise(name)[0], Number(digit)] as const)),
);

const units = [
  { days: 1, group: words("day, days, din, دن") },
  { days: 7, group: words("week, weeks, hafte, ہفتہ, ہفتے") },
  { days: 30, group: words("month, months, mahine, مہینہ, مہینے, ماہ") },
];
// "3 weeks old" or "teen hafte ka". "do din ka bukhar" is a length of illness, not an age.
const oldWords = words("old");
const ofWords = words("ka, ki, کا, کی");
// "1 mahine ke bachay ko" is an age only when a child follows; "teen din ke baad" is not.
const ofBeforeChild = words("ke, kay, کے");
const illnessWords = words("bukhar, khansi, ulti, dard, masla, بخار, کھانسی, الٹی, درد, مسئلہ");

/** The youngest age in days written in the text, or undefined. */
function ageInDays(tokens: string[]): number | undefined {
  const ages: number[] = [];
  const is = (at: number, group: ReturnType<typeof words>) => positions(tokens.slice(at, at + 1), group).length > 0;
  tokens.forEach((token, i) => {
    const count = /^\d{1,3}$/.test(token) ? Number(token) : numberWords.get(token);
    if (count === undefined) return;
    const unit = units.find((value) => is(i + 1, value.group));
    if (!unit) return;
    if (
      is(i + 2, oldWords) ||
      (is(i + 2, ofWords) && !is(i + 3, illnessWords)) ||
      (is(i + 2, ofBeforeChild) && is(i + 3, childRules.childWords))
    ) {
      ages.push(count * unit.days);
    }
  });
  return ages.length > 0 ? Math.min(...ages) : undefined;
}

const newbornWords: Combo = all(words("newborn*, new born, nomolood, navjaat, nozaida, nozaeda, نومولود, نوزائیدہ, نوزایدہ, pehle hafte, پہلے ہفتے"));

function childSign(tokens: string[], ageYears: number | undefined): "full" | "watch" | undefined {
  const days = ageInDays(tokens);
  const newborn = matches(tokens, newbornWords);
  const isChild =
    (ageYears !== undefined && ageYears < 14) ||
    // "my 1 month old" names no child, but is one.
    (days !== undefined && days < 60) ||
    positions(tokens, childRules.childWords).length > 0;
  if (!isChild && !newborn) return undefined;

  const has = (group: Parameters<typeof positions>[1]) => positions(tokens, group).length > 0;
  if (has(childRules.full)) return "full";
  // Under 2 months with fever or unusually cold.
  if (days !== undefined && days < 60 && has(childRules.coldOrFever)) return "full";
  // Any sickness in the first week.
  if ((newborn || (days !== undefined && days <= 7)) && has(childRules.anySickness)) return "full";

  if (newborn || matchesAny(tokens, childRules.watch)) return "watch";
  // Age 0 in the age field: months are not known, so ask.
  if (ageYears === 0 && has(childRules.fever)) return "watch";
  return undefined;
}

export function screen(text: string, options: { ageYears?: number; answer?: FollowUpAnswer } = {}): Screening {
  const raw = tokenise(text);
  // Self-harm comes first: this message is shown even if other signs are present.
  if (matchesAny(raw, selfHarm)) return { kind: "crisis" };

  const tokens = withoutHarmless(raw);
  const full: SignId[] = [];
  const watched: SignId[] = [];
  for (const id of signIds) {
    if (id === "child") {
      const level = childSign(tokens, options.ageYears);
      if (level === "full") full.push(id);
      else if (level === "watch") watched.push(id);
    } else if (matchesAny(tokens, signRules[id].full)) {
      full.push(id);
    } else if (matchesAny(tokens, signRules[id].watch)) {
      watched.push(id);
    }
  }

  if (full.length > 0) return { kind: "emergency", matchedRules: full };
  if (watched.length === 0) return { kind: "clear", watched };
  if (options.answer === undefined) return { kind: "followUp", signs: watched };
  if (options.answer === "no") return { kind: "clear", watched };
  // "yes" and "not sure" are the same.
  return { kind: "emergency", matchedRules: watched.map((id) => `followup:${id}`) };
}
