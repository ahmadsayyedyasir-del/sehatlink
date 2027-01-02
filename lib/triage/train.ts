// Training steps for scripts/model-train.ts. Pure, and the same on every run.
import { softmax, type Score, type Weights } from "./classifier";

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

/** How alike every two vectors are (their dot products). */
export function gramMatrix(vectors: Float64Array[]): Float64Array[] {
  const gram = vectors.map(() => new Float64Array(vectors.length));
  vectors.forEach((a, i) => {
    // Most values are zero, so only the filled places are visited.
    const filled: number[] = [];
    a.forEach((value, place) => {
      if (value !== 0) filled.push(place);
    });
    for (let j = 0; j <= i; j++) {
      const b = vectors[j];
      let sum = 0;
      for (const place of filled) sum += a[place] * b[place];
      gram[i][j] = sum;
      gram[j][i] = sum;
    }
  });
  return gram;
}

function dot(a: Float64Array, b: Float64Array): number {
  let one = 0, two = 0, three = 0, four = 0;
  const end = a.length - (a.length % 4);
  for (let i = 0; i < end; i += 4) {
    one += a[i] * b[i];
    two += a[i + 1] * b[i + 1];
    three += a[i + 2] * b[i + 2];
    four += a[i + 3] * b[i + 3];
  }
  for (let i = end; i < a.length; i++) one += a[i] * b[i];
  return one + two + three + four;
}

/** A trained model written as a share of each training sentence, class by class. */
export type Fit = { rows: number[]; shares: Float64Array[]; bias: number[] };

/**
 * Logistic regression on the chosen rows, by full batch gradient descent with momentum. It works
 * on the dot products, which is fast for a few hundred sentences with thousands of values. Starts
 * at zero, so it has no randomness.
 */
export function fitRows(
  gram: Float64Array[],
  rows: number[],
  labels: number[],
  classCount: number,
  l2: number,
  steps = 300,
): Fit {
  const n = rows.length;
  const k = classCount;
  const inner = rows.map((i) => Float64Array.from(rows, (j) => gram[i][j]));

  // The largest safe step comes from the largest stretch of the data, with the bias as a column of ones.
  let direction: Float64Array = new Float64Array(n).fill(1);
  let stretch = 0;
  for (let round = 0; round < 50; round++) {
    const total = direction.reduce((sum, value) => sum + value, 0);
    const next = Float64Array.from(inner, (row) => total + dot(row, direction));
    stretch = Math.sqrt(next.reduce((sum, value) => sum + value * value, 0));
    direction = next.map((value) => value / stretch);
  }
  const rate = 1 / (l2 + (1.05 * stretch) / (2 * n));

  // One list for each class, because adding up along a list is the slow part of the training.
  let shares: Float64Array[] = Array.from({ length: k }, () => new Float64Array(n));
  let previous = shares;
  let bias: Float64Array = new Float64Array(k);
  let previousBias = bias;
  const logits = new Array<number>(k);
  for (let step = 0; step < steps; step++) {
    const momentum = step / (step + 3);
    const ahead = (now: Float64Array, before: Float64Array) =>
      now.map((value, at) => value + momentum * (value - before[at]));
    const look = shares.map((values, c) => ahead(values, previous[c]));
    const lookBias = ahead(bias, previousBias);
    previous = shares;
    previousBias = bias;
    shares = look.map((values) => values.map((value) => value * (1 - rate * l2)));
    // The bias is not penalised.
    bias = Float64Array.from(lookBias);

    for (let i = 0; i < n; i++) {
      for (let c = 0; c < k; c++) logits[c] = lookBias[c] + dot(inner[i], look[c]);
      const probabilities = softmax(logits);
      for (let c = 0; c < k; c++) {
        const change = (rate * (probabilities[c] - (labels[rows[i]] === c ? 1 : 0))) / n;
        shares[c][i] -= change;
        bias[c] -= change;
      }
    }
  }
  return { rows, shares, bias: Array.from(bias) };
}

/** The classes of one sentence, most likely first. */
export function scoreRow(fit: Fit, gram: Float64Array[], index: number, classes: string[]): Score[] {
  const logits = fit.bias.map(
    (bias, c) => bias + fit.rows.reduce((sum, row, j) => sum + gram[index][row] * fit.shares[c][j], 0),
  );
  return softmax(logits)
    .map((confidence, c) => ({ id: classes[c], confidence }))
    .sort((a, b) => b.confidence - a.confidence);
}

/** The same model as one weight for each value, which is what predict() needs. */
export function toWeights(fit: Fit, vectors: Float64Array[], classes: string[]): Weights {
  const weights = classes.map(() => new Float64Array(vectors[0].length));
  fit.rows.forEach((row, j) => {
    vectors[row].forEach((value, place) => {
      if (value !== 0) weights.forEach((list, c) => (list[place] += fit.shares[c][j] * value));
    });
  });
  return { classes, weights: weights.map((row) => Array.from(row)), bias: fit.bias };
}

export function trainLogistic(
  vectors: Float64Array[],
  labels: number[],
  classes: string[],
  l2: number,
  steps?: number,
): Weights {
  const rows = vectors.map((_, i) => i);
  return toWeights(fitRows(gramMatrix(vectors), rows, labels, classes.length, l2, steps), vectors, classes);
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
