// Scores the classifier and the emergency rules on data/symptom_test.csv and writes
// docs/MODEL_REPORT.md. It only reads the test file.
import { readFileSync, writeFileSync } from "node:fs";
import { screen } from "../lib/triage/emergency";
import { detectLanguage } from "../lib/triage/language";
import { classifier } from "../lib/triage/model";
import model from "../lib/triage/model.json";
import { arrange } from "../lib/triage/results";

type Row = { text: string; language: string; specialty: string; emergency: boolean };
type Result = Row & { alerted: boolean; asked: boolean; top1: boolean; top3: boolean; unclear: boolean };

/** Fields may be in double quotes, with "" for a quote inside them. */
function parseCsv(source: string): string[][] {
  const rows: string[][] = [[""]];
  let quoted = false;
  const text = source.replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i++) {
    const row = rows[rows.length - 1];
    const char = text[i];
    if (quoted) {
      if (char !== '"') row[row.length - 1] += char;
      else if (text[i + 1] === '"') row[row.length - 1] += text[++i];
      else quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === ",") row.push("");
    else if (char === "\n") rows.push([""]);
    else if (char !== "\r") row[row.length - 1] += char;
  }
  return rows;
}

function readRows(): { rows: Row[]; empty: number } {
  const [header, ...lines] = parseCsv(readFileSync("data/symptom_test.csv", "utf8"));
  const column = (line: string[], name: string) => (line[header.indexOf(name)] ?? "").trim();
  const all = lines
    .filter((line) => line.some((field) => field.trim()))
    .map((line) => ({
      text: column(line, "text"),
      language: column(line, "language"),
      specialty: column(line, "specialty"),
      emergency: column(line, "is_emergency").toLowerCase() === "true",
    }));
  const rows = all.filter((row) => row.text);
  return { rows, empty: all.length - rows.length };
}

const of = (count: number, total: number) => (total === 0 ? "score not available" : `${count} of ${total}`);

async function testSection(): Promise<string[]> {
  const { rows, empty } = readRows();
  if (rows.length === 0) {
    return [
      `**Score not available.** All ${empty} rows of \`data/symptom_test.csv\` are empty. The team has to fill them with words from real people.`,
      "",
      "Emergency recall on the test file: score not available.",
    ];
  }

  const results: Result[] = [];
  for (const row of rows) {
    const screening = screen(row.text);
    const first = row.emergency
      ? undefined
      : arrange(await classifier.score(row.text), { threshold: classifier.unclearThreshold });
    results.push({
      ...row,
      language: row.language || detectLanguage(row.text),
      alerted: screening.kind === "emergency" || screening.kind === "crisis",
      asked: screening.kind === "followUp",
      top1: first?.specialties[0].id === row.specialty,
      top3: first?.specialties.some((score) => score.id === row.specialty) ?? false,
      unclear: first?.kind === "unclear",
    });
  }

  const doctorRows = results.filter((row) => !row.emergency);
  const emergencyRows = results.filter((row) => row.emergency);
  const count = (list: Result[], key: "alerted" | "asked" | "top1" | "top3" | "unclear") =>
    list.filter((row) => row[key]).length;
  const line = (label: string, list: Result[]) =>
    `| ${label} | ${of(count(list, "top1"), list.length)} | ${of(count(list, "top3"), list.length)} | ${of(count(list, "unclear"), list.length)} |`;

  return [
    `${rows.length} rows were scored. ${empty} empty rows were skipped.`,
    "",
    "| Language | First suggestion correct | Correct within three | Called unclear |",
    "| --- | --- | --- | --- |",
    ...[...new Set(doctorRows.map((row) => row.language))]
      .sort()
      .map((language) => line(language, doctorRows.filter((row) => row.language === language))),
    line("All", doctorRows),
    "",
    `- Emergency recall: ${of(count(emergencyRows, "alerted"), emergencyRows.length)} alerted at once.`,
    `- Emergency rows that only got the follow-up question: ${of(count(emergencyRows, "asked"), emergencyRows.length)}.`,
    `- Other rows that raised an alert: ${of(count(doctorRows, "alerted"), doctorRows.length)}.`,
  ];
}

async function main() {
  const cv = model.crossValidation;
  const holdout = model.holdout;
  const names: Record<string, string> = { ur: "Urdu script", roman: "Roman Urdu", en: "English" };
  const test = await testSection();
  // Loads the model even when there was nothing to score, so the memory figure is true.
  await classifier.score("warm up");
  const report = [
    "# Model report",
    "",
    "Written by `npm run model:eval`. Do not edit by hand.",
    "",
    "**The training sentences were written with AI help and have not been reviewed by a doctor.** The specialty and ICD-10 labels are first drafts, and so are the emergency rules. Nothing here is a clinical result.",
    "",
    "## Model",
    "",
    `- Version \`${model.modelVersion}\``,
    `- Embeddings: \`${model.embeddingModel}\`, quantised (${model.dtype}), CPU`,
    `- Classifier: logistic regression, L2 ${model.l2}, 10 specialties`,
    `- It reads the sentence vector and ${model.pieceIdf.length} places of letter pieces (weight ${model.pieceWeight}), because Roman Urdu has no fixed spelling`,
    `- Below a top probability of ${model.unclearThreshold} the result is "unclear"`,
    "",
    "## Cross-validation on the training sentences",
    "",
    `${cv.sentences} sentences in ${cv.groups} groups, ${cv.folds} folds, seed ${cv.seed}. The versions of one complaint in different languages stay in the same fold.`,
    "",
    "These numbers say how well the model repeats the labels of sentences written in one style. **They are not a measure of how well it reads real patients.** L2, the letter weight and the threshold were chosen on these same folds, so the numbers are also a little optimistic.",
    "",
    "| Measure | Score |",
    "| --- | --- |",
    `| First suggestion correct | ${of(cv.top1, cv.sentences)} |`,
    `| Correct within three | ${of(cv.top3, cv.sentences)} |`,
    ...Object.entries(cv.byLanguage).map(([id, score]) => `| First correct, ${names[id]} | ${of(score.correct, score.total)} |`),
    `| Baseline: most similar training sentence | ${of(cv.nearestExample, cv.sentences)} |`,
    `| Not called unclear | ${of(cv.answeredAboveThreshold, cv.sentences)} |`,
    `| Correct among those | ${of(cv.correctAboveThreshold, cv.answeredAboveThreshold)} |`,
    "",
    `The threshold is the lowest one at which at least ${Math.round(cv.thresholdTarget * 100)}% of the answers above it are correct in the folds.`,
    "",
    "## Holdout: messy sentences, never trained on",
    "",
    `${holdout.sentences} sentences written with AI help to look like quick typing, mostly Roman Urdu with uneven spelling. They were written before the model was improved and are not in the training data. Some training sentences of the same style were added after the first score on them, so the numbers may be a little optimistic. **They are still not words from real patients.**`,
    "",
    "| Measure | Score |",
    "| --- | --- |",
    `| First suggestion correct | ${of(holdout.top1, holdout.sentences)} |`,
    `| Correct within three | ${of(holdout.top3, holdout.sentences)} |`,
    ...Object.entries(holdout.byLanguage).map(([id, score]) => `| First correct, ${names[id]} | ${of(score.correct, score.total)} |`),
    `| Not called unclear | ${of(holdout.answeredAboveThreshold, holdout.sentences)} |`,
    `| Correct among those | ${of(holdout.correctAboveThreshold, holdout.answeredAboveThreshold)} |`,
    "",
    "The earlier model (300 sentences, sentence vector only) scored 52 of 100 first and 75 of 100 within three on the same sentences, and 26 of 70 in Roman Urdu.",
    "",
    "## Test on sentences from real people",
    "",
    ...test,
    "",
    "## Memory",
    "",
    `The evaluation process used ${Math.round(process.memoryUsage().rss / 1024 / 1024)} MB with the model loaded.`,
    "",
  ];
  writeFileSync("docs/MODEL_REPORT.md", report.join("\n"));
  console.log(test.join("\n"));
  console.log("Wrote docs/MODEL_REPORT.md");
}

void main();
