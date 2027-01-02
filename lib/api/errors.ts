// Every error code the API can answer with, and its HTTP status.
export const errorStatus = {
  INVALID_INPUT: 400,
  NOT_SIGNED_IN: 401,
  WRONG_ROLE: 403,
  NOT_FOUND: 404,
  SLOT_TAKEN: 409,
  TIME_OVERLAP: 409,
  SLOT_IN_PAST: 409,
  NOT_CANCELLABLE: 409,
  NOT_COMPLETABLE: 409,
  TOO_EARLY: 409,
  NOT_EDITABLE: 409,
  NOT_COMPLETED: 409,
  NOT_RESCHEDULABLE: 409,
  CHECK_IN_USE: 409,
  TOO_MANY_REQUESTS: 429,
  UNEXPECTED: 500,
} as const;

export type ErrorCode = keyof typeof errorStatus;

const fromDatabase: Record<string, ErrorCode> = {
  NOT_A_PATIENT: "WRONG_ROLE",
  NOT_FOUND: "NOT_FOUND",
  SLOT_TAKEN: "SLOT_TAKEN",
  TIME_OVERLAP: "TIME_OVERLAP",
  SLOT_IN_PAST: "SLOT_IN_PAST",
  NOT_CANCELLABLE: "NOT_CANCELLABLE",
  NOT_COMPLETABLE: "NOT_COMPLETABLE",
  TOO_EARLY: "TOO_EARLY",
  NOT_COMPLETED: "NOT_COMPLETED",
  NOT_RESCHEDULABLE: "NOT_RESCHEDULABLE",
  INVALID_INPUT: "INVALID_INPUT",
};

/** The database functions raise these names. Anything else stays hidden. */
export function databaseError(message: string): ErrorCode {
  return Object.hasOwn(fromDatabase, message) ? fromDatabase[message] : "UNEXPECTED";
}
