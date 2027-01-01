// The danger signs. The same ids are used by the tick list, the text rules and matched_rules.

export const signIds = [
  "breathing",
  "chest",
  "unconscious",
  "stroke",
  "bleeding",
  "belly",
  "feverNeck",
  "swelling",
  "snakeBite",
  "poisoning",
  "injury",
  "pregnancy",
  "child",
] as const;

export type SignId = (typeof signIds)[number];

/** Confirmed by the developer on 1 January 2027. */
export const EMERGENCY_NUMBERS = { rescue: "1122", edhi: "115" } as const;

// Shown on every alert and result until a doctor signs the rules.
export const CLINICALLY_REVIEWED = false;
