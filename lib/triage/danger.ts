// The second safety layer. The rules in rules.ts only know the phrases written in them; this
// scores any sentence by how much its letters look like the danger sentences it was trained on.
// It can only add a question or a support message. It never removes an alert. Not clinically reviewed.
import { normalise } from "./normalise";

export type DangerModel = {
  modelVersion: string;
  size: number;
  /** A score from here on asks the safety question before any result. */
  askThreshold: number;
  /** A score from here on, but below askThreshold, shows the question above the result. */
  cautionThreshold: number;
  /** A score from here on shows the support message above the result. */
  selfHarmThreshold: number;
  idf: number[];
  danger: { weights: number[]; bias: number };
  selfHarm: { weights: number[]; bias: number };
};

/** FNV-1a over UTF-16 units. */
function hash(text: string): number {
  let value = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) value = Math.imul(value ^ text.charCodeAt(i), 0x01000193);
  return value >>> 0;
}

// Words every kind of sentence uses. The self-harm part leaves them out: with them,
// "I want a checkup" looks like "I want to die".
const filler = new Set(
  normalise(
    "i a an the is am are to of for my me and want wants wanted have has need feel " +
      "main mein mai mujhe mujhay mera meri mere hai hain hoon hun ho ka ki ke ko se aur ye wo " +
      "chahta chahti chahte chahiye chahye raha rahi rahe " +
      "میں مجھے میرا میری میرے ہے ہیں ہوں ہو کا کی کے کو سے اور یہ وہ چاہتا چاہتی چاہتے چاہیے رہا رہی رہے",
  ).split(" "),
);

/** Counts of the 2 to 5 letter pieces of each word, each piece in one of `size` places. */
export function pieces(text: string, size: number, skipFiller = false): Map<number, number> {
  const counts = new Map<number, number>();
  for (const word of normalise(text).split(" ")) {
    if (!word || (skipFiller && filler.has(word))) continue;
    const padded = ` ${word} `;
    for (let length = 2; length <= 5; length++) {
      for (let at = 0; at + length <= padded.length; at++) {
        const place = hash(padded.slice(at, at + length)) % size;
        counts.set(place, (counts.get(place) ?? 0) + 1);
      }
    }
  }
  return counts;
}

/** The pieces weighted by how rare they are, with length 1. */
export function dangerVector(
  text: string,
  idf: ArrayLike<number>,
  skipFiller = false,
): [place: number, value: number][] {
  const list = [...pieces(text, idf.length, skipFiller)].map(
    ([place, count]) => [place, (1 + Math.log(count)) * idf[place]] as [number, number],
  );
  const length = Math.sqrt(list.reduce((sum, [, value]) => sum + value * value, 0)) || 1;
  return list.map(([place, value]) => [place, value / length]);
}

export function probability(
  vector: [number, number][],
  part: { weights: ArrayLike<number>; bias: number },
): number {
  const sum = vector.reduce((total, [place, value]) => total + part.weights[place] * value, part.bias);
  return 1 / (1 + Math.exp(-sum));
}

export function dangerCheck(
  text: string,
  model: DangerModel,
): { ask: boolean; caution: boolean; support: boolean } {
  const danger = probability(dangerVector(text, model.idf), model.danger);
  return {
    ask: danger >= model.askThreshold,
    caution: danger >= model.cautionThreshold && danger < model.askThreshold,
    support: probability(dangerVector(text, model.idf, true), model.selfHarm) >= model.selfHarmThreshold,
  };
}
