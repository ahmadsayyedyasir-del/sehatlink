// Trains the small classifier on data/symptom_examples.json and writes lib/triage/model.json.
// It never reads data/symptom_test.csv. data/symptom_holdout.json is only scored, never trained on.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { predict } from "../lib/triage/classifier";
import { embed, EMBEDDING_DTYPE, EMBEDDING_MODEL } from "../lib/triage/embed";
import { features, pieceIdf } from "../lib/triage/features";
import { chooseThreshold, fitRows, gramMatrix, groupFolds, nearestLabel, scoreRow, toWeights } from "../lib/triage/train";

const SEED = 2027;
const FOLDS = 5;
const L2_VALUES = [0.00001, 0.00003, 0.0001];
// How much the letter pieces count beside the sentence vector.
const PIECE_WEIGHTS = [1, 1.5, 2];
// The lowest share of correct answers accepted among those not called unclear.
const TARGET = 0.85;

type Holdout = { text: string; language: string; specialty: string };
type Example = { text: string; language: string; specialty: string; icd10_chapter: string; group: string };

async function main() {
  const source = readFileSync("data/symptom_examples.json", "utf8");
  const examples = JSON.parse(source) as Example[];
  const classes = [...new Set(examples.map((example) => example.specialty))];
  const labels = examples.map((example) => classes.indexOf(example.specialty));

  const embeddings: Float64Array[] = [];
  for (const example of examples) embeddings.push(await embed(example.text));
  // Counted over all training sentences. It uses no labels.
  const idf = pieceIdf(examples.map((example) => example.text));
  const vectorsAt = (weight: number) => examples.map((example, i) => features(embeddings[i], example.text, idf, weight));

  const samples = examples.map((example) => ({ label: example.specialty, group: example.group }));
  const folds = groupFolds(samples, FOLDS, SEED);
  const part = (fold: number, inside: boolean) =>
    examples.map((_, i) => i).filter((i) => (folds[i] === fold) === inside);

  // Every sentence is guessed once by a model that did not see its group.
  const outOfFold = (gram: Float64Array[], l2: number) => {
    const guesses: { confidence: number; correct: boolean; top3: boolean; loss: number }[] = [];
    for (let fold = 0; fold < FOLDS; fold++) {
      const fit = fitRows(gram, part(fold, false), labels, classes.length, l2);
      for (const i of part(fold, true)) {
        const scores = scoreRow(fit, gram, i, classes);
        const truth = scores.find((score) => score.id === examples[i].specialty)!;
        guesses[i] = {
          confidence: scores[0].confidence,
          correct: scores[0].id === truth.id,
          top3: scores.slice(0, 3).includes(truth),
          loss: -Math.log(Math.max(truth.confidence, 1e-12)),
        };
      }
    }
    return guesses;
  };

  const tried = PIECE_WEIGHTS.flatMap((weight) => {
    const gram = gramMatrix(vectorsAt(weight));
    return L2_VALUES.map((l2) => {
      const guesses = outOfFold(gram, l2);
      const loss = guesses.reduce((sum, guess) => sum + guess.loss, 0) / guesses.length;
      const correct = guesses.filter((guess) => guess.correct).length;
      console.log(`Pieces ${weight}, L2 ${l2}: ${correct} of ${guesses.length} correct, log loss ${loss.toFixed(3)}`);
      return { weight, l2, loss, correct, guesses };
    });
  });
  const best = tried.reduce((a, b) => (b.loss < a.loss ? b : a));
  const threshold = chooseThreshold(best.guesses, TARGET);
  const sure = best.guesses.filter((guess) => guess.confidence >= threshold);

  let nearest = 0;
  for (let fold = 0; fold < FOLDS; fold++) {
    const train = part(fold, false);
    for (const i of part(fold, true)) {
      const guess = nearestLabel(embeddings[i], train.map((n) => embeddings[n]), train.map((n) => labels[n]));
      if (guess === labels[i]) nearest++;
    }
  }

  // The usual ICD-10 body system of each specialty. "Symptoms" (R) and "check-ups" (Z) name none,
  // and general physicians and children's doctors treat every system.
  const chapters = Object.fromEntries(
    classes.map((id) => {
      if (id === "general-physician" || id === "pediatrics") return [id, "R00-R99"];
      const counts = new Map<string, number>();
      for (const example of examples) {
        const code = example.icd10_chapter.split(" ")[0];
        if (example.specialty !== id || code.startsWith("R") || code.startsWith("Z")) continue;
        counts.set(code, (counts.get(code) ?? 0) + 1);
      }
      return [id, [...counts].sort((a, b) => b[1] - a[1])[0][0]];
    }),
  );

  const vectors = vectorsAt(best.weight);
  const all = examples.map((_, i) => i);
  const final = toWeights(fitRows(gramMatrix(vectors), all, labels, classes.length, best.l2), vectors, classes);
  const round = (value: number) => Number(value.toFixed(4));

  // Written in a messier style than the training sentences, and never trained on.
  const holdout = JSON.parse(readFileSync("data/symptom_holdout.json", "utf8")) as Holdout[];
  const answers: { language: string; correct: boolean; top3: boolean; sure: boolean }[] = [];
  for (const row of holdout) {
    const scores = predict(final, features(await embed(row.text), row.text, idf, best.weight));
    answers.push({
      language: row.language,
      correct: scores[0].id === row.specialty,
      top3: scores.slice(0, 3).some((score) => score.id === row.specialty),
      sure: scores[0].confidence >= threshold,
    });
  }
  const byLanguage = Object.fromEntries(
    ["ur", "roman", "en"].map((language) => {
      const rows = best.guesses.filter((_, i) => examples[i].language === language);
      return [language, { correct: rows.filter((row) => row.correct).length, total: rows.length }];
    }),
  );

  const holdoutByLanguage = Object.fromEntries(
    ["ur", "roman", "en"].map((language) => {
      const rows = answers.filter((row) => row.language === language);
      return [language, { correct: rows.filter((row) => row.correct).length, total: rows.length }];
    }),
  );

  const body = {
    embeddingModel: EMBEDDING_MODEL,
    dtype: EMBEDDING_DTYPE,
    l2: best.l2,
    pieceWeight: best.weight,
    unclearThreshold: threshold,
    chapters,
    crossValidation: {
      sentences: examples.length,
      groups: new Set(examples.map((example) => example.group)).size,
      folds: FOLDS,
      seed: SEED,
      top1: best.correct,
      top3: best.guesses.filter((guess) => guess.top3).length,
      byLanguage,
      nearestExample: nearest,
      thresholdTarget: TARGET,
      answeredAboveThreshold: sure.length,
      correctAboveThreshold: sure.filter((guess) => guess.correct).length,
    },
    holdout: {
      sentences: answers.length,
      top1: answers.filter((row) => row.correct).length,
      top3: answers.filter((row) => row.top3).length,
      byLanguage: holdoutByLanguage,
      answeredAboveThreshold: answers.filter((row) => row.sure).length,
      correctAboveThreshold: answers.filter((row) => row.sure && row.correct).length,
    },
    pieceIdf: idf.map((value) => Number(value.toFixed(3))),
    classes: final.classes,
    bias: final.bias.map(round),
    weights: final.weights.map((row) => row.map(round)),
  };
  // The version changes whenever the data, the settings or the weights change.
  const modelVersion = `logreg-${createHash("sha256").update(JSON.stringify(body)).digest("hex").slice(0, 10)}`;
  writeFileSync("lib/triage/model.json", `${JSON.stringify({ modelVersion, ...body })}\n`);

  console.log(`Chosen pieces ${best.weight}, L2 ${best.l2}, unclear below ${threshold}. Folds: ${best.correct} of ${examples.length}.`);
  console.log("Holdout:", JSON.stringify(body.holdout));
  console.log(`Nearest-example baseline: ${nearest} of ${examples.length}.`);
  console.log(`Saved lib/triage/model.json as ${modelVersion}.`);
  console.log(`Memory in use: ${Math.round(process.memoryUsage().rss / 1024 / 1024)} MB`);
}

void main();
