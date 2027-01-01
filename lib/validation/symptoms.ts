import { z } from "zod";

export const TEXT_MIN = 3;
export const TEXT_MAX = 1000;

export const symptomCheckSchema = z.object({
  text: z.string().trim().min(TEXT_MIN).max(TEXT_MAX),
  ageYears: z.number().int().min(0).max(120).optional(),
  sex: z.enum(["female", "male"]).optional(),
  consent: z.boolean().default(false),
  answer: z.enum(["yes", "no", "not_sure"]).optional(),
});
