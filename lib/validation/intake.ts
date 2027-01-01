import { z } from "zod";
import { ANSWER_MAX, choices, questionsFor } from "@/lib/intake/questions";

export const intakeRequestSchema = z.object({
  answers: z.record(z.string(), z.string()),
  followUp: z.enum(["yes", "no", "not_sure"]).optional(),
});

/** Known questions of this specialty only. Empty answers are left out; the complaint is needed. */
export function answersSchema(specialtyId: string) {
  const shape = Object.fromEntries(
    questionsFor(specialtyId).map(({ id, type }) => {
      const value =
        type === "text" ? z.string().trim().max(ANSWER_MAX) : z.enum([...choices[type], ""]);
      return [id, id === "complaint" ? z.string().trim().min(1).max(ANSWER_MAX) : value.optional()];
    }),
  );
  return z
    .strictObject(shape)
    .transform((answers) => Object.fromEntries(Object.entries(answers).filter(([, value]) => value)) as Record<string, string>);
}

export const noteSchema = z.object({
  note: z.string().trim().min(1).max(4000),
  followUpDate: z.preprocess((value) => (value === "" ? undefined : value), z.iso.date().optional()),
});
