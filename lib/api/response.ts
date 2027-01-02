import { errorStatus, type ErrorCode } from "./errors";

const messages: Record<ErrorCode, string> = {
  INVALID_INPUT: "The request is not valid.",
  NOT_SIGNED_IN: "Sign in first.",
  WRONG_ROLE: "Your account cannot do this.",
  NOT_FOUND: "Not found.",
  SLOT_TAKEN: "This time has just been booked.",
  TIME_OVERLAP: "You already have a visit at this time.",
  SLOT_IN_PAST: "This time has passed.",
  NOT_CANCELLABLE: "This visit can no longer be cancelled.",
  NOT_COMPLETABLE: "This visit cannot be marked completed.",
  TOO_EARLY: "This visit can be completed from its own day.",
  NOT_EDITABLE: "These answers can no longer be changed.",
  NOT_COMPLETED: "Only a completed visit can be rated.",
  NOT_RESCHEDULABLE: "The time of this visit can no longer be changed.",
  CHECK_IN_USE: "This check belongs to a visit.",
  TOO_MANY_REQUESTS: "Too many requests. Try again in a few minutes.",
  UNEXPECTED: "Something went wrong.",
};

export const ok = (data: unknown, status = 200) => Response.json({ data }, { status });

export const fail = (code: ErrorCode) =>
  Response.json({ error: { code, message: messages[code] } }, { status: errorStatus[code] });

/** No database text or stack trace reaches the caller. */
export async function handle(run: () => Promise<Response>): Promise<Response> {
  try {
    return await run();
  } catch {
    return fail("UNEXPECTED");
  }
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}
