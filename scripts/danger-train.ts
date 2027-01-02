// Trains the second safety layer on data/danger_examples.json and data/symptom_examples.json and
// writes lib/triage/danger.json. It never reads data/symptom_test.csv.
// Rounds 4, 6 and 9 are the test. The other rounds choose the thresholds, then the saved model uses all.
// Rounds 5 and 7 hold everyday sentences that look like danger but are not ("I want a checkup"),
// and more self-harm wording for this layer. The rules were not written from round 7.
// Rounds 8 and 9 are short answers of the intake form ("no", "koi nahi", "penicillin").
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dangerVector, pieces, probability, type DangerModel } from "../lib/triage/danger";
import { screen } from "../lib/triage/emergency";
import { random } from "../lib/triage/train";

const SIZE = 8192;
const SEED = 2027;
const FOLDS = 5;
const L2 = 0.0001;
// The largest share of ordinary sentences that may get a question, or a support message.
const MAX_ASKED = 0.05;
// The largest share that may get a question at all, before the result or above it.
const MAX_CAUTIONED = 0.15;
const MAX_SUPPORT = 0.01;

type Label = "danger" | "self_harm" | "ordinary";
const TEST_ROUNDS = [4, 6, 9];

type Row = { text: string; label: Label; round: number };

function fit(vectors: [number, number][][], targets: boolean[]) {
  const weights = new Float64Array(SIZE);
  let bias = 0;
  const positive = targets.filter(Boolean).length;
  // Both sides count the same, however many sentences each has.
  const share = (target: boolean) => 0.5 / (target ? positive : targets.length - positive);
  for (let step = 0; step < 3000; step++) {
    const gradient = new Float64Array(SIZE);
    let biasGradient = 0;
    vectors.forEach((vector, n) => {
      const error = (probability(vector, { weights, bias }) - (targets[n] ? 1 : 0)) * share(targets[n]);
      for (const [place, value] of vector) gradient[place] += error * value;
      biasGradient += error;
    });
    for (let j = 0; j < SIZE; j++) weights[j] -= 3 * (gradient[j] + L2 * weights[j]);
    bias -= 3 * biasGradient;
  }
  return { weights: Array.from(weights), bias };
}

// The intake form uses only the self-harm part, so its short answers stay out of the danger part.
const SHORT_TRAIN = 8;
const forDanger = (row: Row) => row.round !== SHORT_TRAIN;

function train(rows: Row[]) {
  const sentences = rows.filter(forDanger);
  const seen = new Float64Array(SIZE);
  for (const row of sentences) for (const place of pieces(row.text, SIZE).keys()) seen[place]++;
  const idf = Array.from(seen, (count) => Math.log((1 + sentences.length) / (1 + count)) + 1);
  const danger = sentences.filter((row) => row.label !== "self_harm");
  return {
    idf,
    danger: fit(
      danger.map((row) => dangerVector(row.text, idf)),
      danger.map((row) => row.label === "danger"),
    ),
    selfHarm: fit(
      rows.map((row) => dangerVector(row.text, idf, true)),
      rows.map((row) => row.label === "self_harm"),
    ),
  };
}

type Scored = Row & { danger: number; selfHarm: number };
const score = (rows: Row[], model: ReturnType<typeof train>): Scored[] =>
  rows.map((row) => {
    return {
      ...row,
      danger: probability(dangerVector(row.text, model.idf), model.danger),
      selfHarm: probability(dangerVector(row.text, model.idf, true), model.selfHarm),
    };
  });

/** The lowest threshold that stays within the allowed share of ordinary sentences. */
function threshold(rows: Scored[], key: "danger" | "selfHarm", allowed: number): number {
  const ordinary = rows.filter((row) => row.label === "ordinary");
  for (let percent = 5; percent < 95; percent++) {
    if (ordinary.filter((row) => row[key] >= percent / 100).length / ordinary.length <= allowed) return percent / 100;
  }
  return 0.95;
}

const source = readFileSync("data/danger_examples.json", "utf8");
const symptoms = readFileSync("data/symptom_examples.json", "utf8");
const all = JSON.parse(source) as Row[];
// The specialty sentences count as ordinary, except those the rules already stop.
const ordinary = (JSON.parse(symptoms) as { text: string }[])
  .filter((row) => screen(row.text).kind === "clear")
  .map((row): Row => ({ text: row.text, label: "ordinary", round: 0 }));

const early = [
  ...all.filter((row) => !TEST_ROUNDS.includes(row.round) && forDanger(row)),
  ...ordinary,
  // Last, so the folds of the sentences do not change when short answers are added.
  ...all.filter((row) => row.round === SHORT_TRAIN),
];
const next = random(SEED);
const folds = early.map(() => Math.floor(next() * FOLDS));
const outOfFold = Array.from({ length: FOLDS }, (_, fold) =>
  score(early.filter((_, i) => folds[i] === fold), train(early.filter((_, i) => folds[i] !== fold))),
).flat();
const askThreshold = threshold(outOfFold.filter(forDanger), "danger", MAX_ASKED);
const cautionThreshold = threshold(outOfFold.filter(forDanger), "danger", MAX_CAUTIONED);
const selfHarmThreshold = threshold(outOfFold, "selfHarm", MAX_SUPPORT);

const found = (label: Label, key: "danger" | "selfHarm", from: number) => {
  const rows = outOfFold.filter((row) => row.label === label);
  return `${rows.filter((row) => row[key] >= from).length} of ${rows.length}`;
};
console.log(`Folds, second layer alone: danger ${found("danger", "danger", cautionThreshold)}, self-harm ${found("self_harm", "selfHarm", selfHarmThreshold)}.`);

// Written after the rules they test, and not used above.
// Messy everyday complaints, as people type them in the symptom checker. Never trained on.
const typed = (JSON.parse(readFileSync("data/symptom_holdout.json", "utf8")) as { text: string }[])
  .filter((row) => screen(row.text).kind === "clear")
  .map((row): Row => ({ text: row.text, label: "ordinary", round: 0 }));
const earlyModel = train(early);
const test = score(all.filter((row) => TEST_ROUNDS.includes(row.round)), earlyModel);
const SHORT_ANSWERS = 9;
const groups = {
  danger: test.filter((row) => row.label === "danger"),
  self_harm: test.filter((row) => row.label === "self_harm"),
  ordinary: test.filter((row) => row.label === "ordinary" && row.round !== SHORT_ANSWERS),
  short_answers: test.filter((row) => row.round === SHORT_ANSWERS),
  typed_complaints: score(typed, earlyModel),
};
// Caught, or for ordinary text: interrupted. For self-harm and for the intake form, which has no
// general question, only the support message counts.
const evaluation = Object.fromEntries(
  Object.entries(groups).map(([name, rows]) => {
    const usesDanger = name !== "self_harm" && name !== "short_answers";
    const rules = rows.map((row) => screen(row.text).kind);
    const support = rows.map((row, i) => rules[i] === "crisis" || row.selfHarm >= selfHarmThreshold);
    const byRules = rules.map((kind) => (name === "self_harm" ? kind === "crisis" : kind !== "clear"));
    const byBoth = rows.map(
      (row, i) => byRules[i] || support[i] || (usesDanger && row.danger >= cautionThreshold),
    );
    const count = (list: boolean[]) => list.filter(Boolean).length;
    return [
      name,
      {
        total: rows.length,
        rulesOnly: count(byRules),
        // Stopped before a result: an alert, a question or the support message.
        stopped: count(rows.map((row, i) => byRules[i] || support[i] || (usesDanger && row.danger >= askThreshold))),
        // The same, and those that get the question above their result.
        withModel: count(byBoth),
        supportMessage: count(support),
      },
    ];
  }),
);

// The short answers used as a test (round 9) also stay out of the danger part.
const final = train([...all.map((row) => (row.round === SHORT_ANSWERS ? { ...row, round: SHORT_TRAIN } : row)), ...ordinary]);
const round = (value: number) => Number(value.toFixed(3));
const part = (value: { weights: number[]; bias: number }) => ({
  weights: value.weights.map(round),
  bias: round(value.bias),
});
const body = {
  size: SIZE,
  askThreshold,
  cautionThreshold,
  selfHarmThreshold,
  evaluation,
  idf: final.idf.map(round),
  danger: part(final.danger),
  selfHarm: part(final.selfHarm),
};
const modelVersion = `danger-${createHash("sha256").update(JSON.stringify(body)).digest("hex").slice(0, 10)}`;
writeFileSync("lib/triage/danger.json", `${JSON.stringify({ modelVersion, ...body } satisfies DangerModel & { evaluation: unknown })}\n`);
console.log(`Thresholds: question before the result from ${askThreshold}, above it from ${cautionThreshold}, support message from ${selfHarmThreshold}.`);
console.log("Rounds 4, 6 and 9, not used for training or thresholds (caught, or for ordinary: interrupted):");
console.table(evaluation);
console.log(`Saved lib/triage/danger.json as ${modelVersion}.`);
