// A signed-out visitor's check, held in the browser tab so it can be saved after sign-in.
import { z } from "zod";
import type { CheckResult } from "./check";

export const HELD_KEY = "heldCheck";
export const HELD_MINUTES = 30;

const schema = z.object({
  text: z.string().min(1).max(1000),
  age: z.string().max(3),
  sex: z.enum(["", "female", "male"]),
  answer: z.enum(["yes", "no", "not_sure"]).optional(),
  heldAt: z.number(),
});

export type Held = z.infer<typeof schema>;

/** Never an alert, self-harm or support text, and not before the result is final. */
export function holdable(result: CheckResult): boolean {
  const final = result.kind === "suggestion" || result.kind === "unclear" || result.kind === "unsupported";
  return final && !result.support && !result.followUp;
}

export function parseHeld(raw: string | null): Held | null {
  if (!raw) return null;
  try {
    return schema.parse(JSON.parse(raw));
  } catch {
    return null;
  }
}

/** Null once the time limit has passed. */
export function readHeld(raw: string | null, now: number): Held | null {
  const held = parseHeld(raw);
  return held && now - held.heldAt < HELD_MINUTES * 60_000 ? held : null;
}
