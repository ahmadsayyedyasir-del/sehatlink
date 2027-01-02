import { z } from "zod";

export const ratingSchema = z.object({ stars: z.int().min(1).max(5) });
