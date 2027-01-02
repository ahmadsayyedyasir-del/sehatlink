import { z } from "zod";

export const reviewSchema = z.object({ status: z.enum(["approved", "rejected"]) });

export type ReviewStatus = z.infer<typeof reviewSchema>["status"];
