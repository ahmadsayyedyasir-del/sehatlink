import { describe, expect, it } from "vitest";
import examples from "../../data/symptom_examples.json";
import holdout from "../../data/symptom_holdout.json";
import { predict } from "../../lib/triage/classifier";
import { features, PIECE_PLACES, pieceIdf } from "../../lib/triage/features";
import model from "../../lib/triage/model.json";
import { fitRows, gramMatrix, scoreRow, toWeights } from "../../lib/triage/train";

const length = (values: Float64Array) => Math.sqrt(values.reduce((sum, value) => sum + value * value, 0));

describe("features", () => {
  const idf = pieceIdf(["kharish hai", "khansi hai", "bukhar hai"]);

  it("puts the letter pieces after the sentence vector, with their own weight", () => {
    const vector = features([0.6, 0.8], "kharish", idf, 1.5);
    expect(vector.length).toBe(2 + PIECE_PLACES);
    expect([vector[0], vector[1]]).toEqual([0.6, 0.8]);
    expect(length(vector.slice(2))).toBeCloseTo(1.5);
  });

  it("finds two spellings of a word more alike than two words", () => {
    const [a, b, c] = ["khaarish", "kharish", "bukhar"].map((text) => features([], text, idf, 1));
    const alike = (x: Float64Array, y: Float64Array) => x.reduce((sum, value, i) => sum + value * y[i], 0);
    expect(alike(a, b)).toBeGreaterThan(2 * alike(a, c));
  });

  it("fits the saved model", () => {
    expect(model.weights).toHaveLength(model.classes.length);
    for (const row of model.weights) expect(row).toHaveLength(384 + model.pieceIdf.length);
  });
});

describe("training on dot products", () => {
  it("gives the same scores as the weights made from it", () => {
    const vectors = [[1, 0, 0.2], [0.9, 0.1, 0], [0, 1, 0.1], [0.1, 0.8, 0], [0.5, 0.5, 1]].map((v) => Float64Array.from(v));
    const gram = gramMatrix(vectors);
    const fit = fitRows(gram, [0, 1, 2, 3], [0, 0, 1, 1, 0], 2, 0.001);
    const weights = toWeights(fit, vectors, ["a", "b"]);
    const byGram = scoreRow(fit, gram, 4, ["a", "b"]);
    const byWeights = predict(weights, vectors[4]);
    expect(byGram[0].id).toBe(byWeights[0].id);
    expect(byGram[0].confidence).toBeCloseTo(byWeights[0].confidence, 6);
  });
});

describe("the holdout sentences", () => {
  it("are not in the training data", () => {
    const trained = new Set(examples.map((example) => example.text));
    expect(holdout.filter((row) => trained.has(row.text))).toEqual([]);
  });
});
