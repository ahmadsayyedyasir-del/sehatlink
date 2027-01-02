// What the specialty classifier looks at: the sentence vector for the meaning, then letter
// pieces for the spelling. Roman Urdu has no fixed spelling and the sentence model knows it
// poorly, so "khujli", "khujlee" and "kharish" need the letters. Pure.
import { dangerVector, pieces } from "./danger";

export const PIECE_PLACES = 8192;

/** How rare each letter piece is in the training sentences. */
export function pieceIdf(texts: string[]): number[] {
  const seen = new Float64Array(PIECE_PLACES);
  for (const text of texts) for (const place of pieces(text, PIECE_PLACES).keys()) seen[place]++;
  return Array.from(seen, (count) => Math.log((1 + texts.length) / (1 + count)) + 1);
}

/** The sentence vector (length 1), then the letter pieces (length `weight`). */
export function features(
  embedding: ArrayLike<number>,
  text: string,
  idf: ArrayLike<number>,
  weight: number,
): Float64Array {
  const vector = new Float64Array(embedding.length + idf.length);
  vector.set(embedding);
  for (const [place, value] of dangerVector(text, idf)) vector[embedding.length + place] = weight * value;
  return vector;
}
