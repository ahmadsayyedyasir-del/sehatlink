// Word matching on normalised text. Pure.
import { normalise } from "./normalise";

type Word = { text: string; prefix: boolean };
type Phrase = Word[];

/** Any one of these phrases. */
export type Group = Phrase[];

/** Every group must appear, close together. Negations are not looked for on purpose. */
export type Combo = { groups: Group[]; window: number };

/** Words are separated by commas. A trailing * matches any ending. */
export function words(list: string): Group {
  return list
    .split(",")
    .map((phrase) => phrase.trim())
    .filter(Boolean)
    .map((phrase) =>
      phrase.split(" ").map((word) => ({
        text: normalise(word.replace("*", "")),
        prefix: word.endsWith("*"),
      })),
    );
}

export const all = (...groups: Group[]): Combo => ({ groups, window: 6 });
export const within = (window: number, ...groups: Group[]): Combo => ({ groups, window });

/** Where each phrase of the group starts. */
export function positions(tokens: string[], group: Group): number[] {
  const found: number[] = [];
  for (let start = 0; start < tokens.length; start++) {
    const fits = (phrase: Phrase) =>
      phrase.every((word, i) => {
        const token = tokens[start + i];
        return token !== undefined && (word.prefix ? token.startsWith(word.text) : token === word.text);
      });
    if (group.some(fits)) found.push(start);
  }
  return found;
}

export function matches(tokens: string[], combo: Combo): boolean {
  const places = combo.groups.map((group) => positions(tokens, group));
  // One group leads; every other group needs a place near that one.
  return places[0].some((lead) =>
    places.slice(1).every((list) => list.some((at) => Math.abs(at - lead) <= combo.window)),
  );
}

export const matchesAny = (tokens: string[], combos: Combo[]) => combos.some((combo) => matches(tokens, combo));
