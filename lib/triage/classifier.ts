// Logistic regression over sentence embeddings. Pure.

export type Weights = {
  classes: string[];
  /** One row per class, one number per embedding value. */
  weights: number[][];
  bias: number[];
};

export type Score = { id: string; confidence: number };

export function softmax(logits: number[]): number[] {
  const highest = Math.max(...logits);
  const powers = logits.map((value) => Math.exp(value - highest));
  const total = powers.reduce((sum, value) => sum + value, 0);
  return powers.map((value) => value / total);
}

/** Every class with its probability, most likely first. */
export function predict(model: Weights, vector: ArrayLike<number>): Score[] {
  const logits = model.weights.map((row, k) => {
    let sum = model.bias[k];
    for (let j = 0; j < row.length; j++) sum += row[j] * vector[j];
    return sum;
  });
  return softmax(logits)
    .map((confidence, k) => ({ id: model.classes[k], confidence }))
    .sort((a, b) => b.confidence - a.confidence);
}
