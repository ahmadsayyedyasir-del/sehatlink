// The summary is built when it is read and never stored. Pure: no database and no network.
import { allQuestions, type QuestionId, type QuestionType } from "./questions";

export type SummaryLine = { id: QuestionId; type: QuestionType; value: string };

/** Answered questions only, in form order. Anything unknown in the stored object is left out. */
export function summarise(answers: unknown): SummaryLine[] {
  const stored = (typeof answers === "object" && answers !== null ? answers : {}) as Record<string, unknown>;
  return allQuestions.flatMap(({ id, type }) => {
    const value = stored[id];
    return typeof value === "string" && value.trim() ? [{ id, type, value }] : [];
  });
}
