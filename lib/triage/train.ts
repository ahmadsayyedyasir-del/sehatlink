// Training steps for scripts/model-train.ts. Pure, and the same on every run.
import { softmax, type Weights } from "./classifier";

export type Sample = { label: string; group: string };

/** A small seeded random generator (mulberry32). */
export function random(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The fold of each sample. A group (one complaint in several languages) stays in one fold,
 * so a translation of a tested sentence is never in the training part.
 */
export function groupFolds(samples: Sample[], folds: number, seed: number): number[] {
  const next = random(seed);
  const byLabel = new Map<string, string[]>();
  for (const { label, group } of samples) {
    const groups = byLabel.get(label) ?? [];
    if (!groups.includes(group)) groups.push(group);
    byLabel.set(label, groups);
  }

  const foldOf = new Map<string, number>();
  let turn = 0;
  for (const groups of byLabel.values()) {
    for (let i = groups.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [groups[i], groups[j]] = [groups[j], groups[i]];
    }
    // Dealt out in turn, so every fold gets a share of every specialty.
    for (const group of groups) foldOf.set(group, turn++ % folds);
  }
  return samples.map((sample) => foldOf.get(sample.group)!);
}

/** Full batch gradient descent with momentum. Starts at zero, so it has no randomness. */
export function trainLogistic(
  vectors: Float64Array[],
  labels: number[],
  classes: string[],
  l2: number,
  steps = 1500,
): Weights {
  const size = vectors[0].length;
  const count = classes.length;
  const width = size + 1; // the last column is the bias
  let current = new Float64Array(count * width);
  let previous = new Float64Array(count * width);
  const gradient = new Float64Array(count * width);
  const rate = 1 / (1 + l2);

  for (let step = 0; step < steps; step++) {
    const momentum = step / (step + 3);
    const look = current.map((value, i) => value + momentum * (value - previous[i]));
    gradient.fill(0);

    vectors.forEach((vector, n) => {
      const logits = classes.map((_, k) => {
        let sum = look[k * width + size];
        for (let j = 0; j < size; j++) sum += look[k * width + j] * vector[j];
        return sum;
      });
      softmax(logits).forEach((probability, k) => {
        const error = (probability - (labels[n] === k ? 1 : 0)) / vectors.length;
        for (let j = 0; j < size; j++) gradient[k * width + j] += error * vector[j];
        gradient[k * width + size] += error;
      });
    });

    previous = current;
    current = look.map((value, i) => {
      const penalty = i % width === size ? 0 : l2 * value; // the bias is not penalised
      return value - rate * (gradient[i] + penalty);
    });
  }

  return {
    classes,
    weights: classes.map((_, k) => Array.from(current.subarray(k * width, k * width + size))),
    bias: classes.map((_, k) => current[k * width + size]),
  };
}

/** The baseline: the label of the most similar training sentence. Vectors have length 1. */
export function nearestLabel(vector: Float64Array, vectors: Float64Array[], labels: number[]): number {
  let best = 0;
  let bestScore = -Infinity;
  vectors.forEach((other, n) => {
    let score = 0;
    for (let j = 0; j < vector.length; j++) score += vector[j] * other[j];
    if (score > bestScore) [best, bestScore] = [labels[n], score];
  });
  return best;
}

export type Guess = { confidence: number; correct: boolean };

/** The lowest threshold at which the answers above it are right often enough. */
export function chooseThreshold(guesses: Guess[], target: number): number {
  for (let percent = 0; percent <= 95; percent++) {
    const kept = guesses.filter((guess) => guess.confidence >= percent / 100);
    if (kept.length === 0) break;
    if (kept.filter((guess) => guess.correct).length / kept.length >= target) return percent / 100;
  }
  return 0.95;
}
