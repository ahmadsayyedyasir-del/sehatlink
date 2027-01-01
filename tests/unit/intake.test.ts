import { describe, expect, it } from "vitest";
import { databaseError, errorStatus } from "../../lib/api/errors";
import { specialtyIds } from "../../lib/doctors/values";
import { dictionaries } from "../../lib/i18n";
import { allQuestions, questionsFor } from "../../lib/intake/questions";
import { checkIntake } from "../../lib/intake/safety";
import { summarise } from "../../lib/intake/summary";
import { answersSchema, noteSchema } from "../../lib/validation/intake";

describe("intake questions", () => {
  it.each(specialtyIds)("has six common and three own for %s", (id) => {
    const questions = questionsFor(id);
    expect(questions).toHaveLength(9);
    expect(questions[0].id).toBe("complaint");
  });

  it("has a label for every question, and no question about a dose", () => {
    for (const { id } of allQuestions) {
      expect(dictionaries.en.intake.questions[id], id).toBeTruthy();
      expect(dictionaries.en.intake.questions[id]).not.toMatch(/dose|how much/i);
    }
  });
});

describe("intake answers", () => {
  const schema = answersSchema("cardiology");

  it("keeps filled answers and drops empty ones", () => {
    const input = { complaint: " pain ", since: "today", medicines: "", severity: "" };
    expect(schema.parse(input)).toEqual({ complaint: "pain", since: "today" });
  });

  it.each([
    {},
    { complaint: "  " },
    { complaint: "x", fever: "yes" },
    { complaint: "x", since: "yesterday" },
    { complaint: "x".repeat(501) },
  ])("refuses %j", (input) => {
    expect(schema.safeParse(input).success).toBe(false);
  });

  it("is summarised in form order without unknown keys", () => {
    const lines = summarise({ severity: "mild", complaint: "pain", extra: "x", allergies: " " });
    expect(lines.map((line) => line.id)).toEqual(["complaint", "severity"]);
    expect(summarise(null)).toEqual([]);
  });
});

describe("safety on intake text", () => {
  const never = () => false;

  it("saves ordinary answers", () => {
    expect(checkIntake(["my knee hurts", "penicillin"], never)).toMatchObject({ save: true, emergency: false });
  });

  it("does not save self-harm text", () => {
    expect(checkIntake(["my knee hurts", "I want to die"], never)).toMatchObject({ save: false, crisis: true });
  });

  it("does not save what the second layer flags, even beside an alert", () => {
    const flags = (text: string) => text === "flagged";
    expect(checkIntake(["flagged"], flags)).toMatchObject({ save: false, support: true });
    expect(checkIntake(["I cannot breathe", "flagged"], flags)).toMatchObject({ save: false, emergency: true });
  });

  it("saves an alert", () => {
    expect(checkIntake(["I cannot breathe"], never)).toMatchObject({ save: true, emergency: true, followUp: null });
  });

  it("asks about a watched word before saving, and follows the answer", () => {
    const text = ["seene mein jalan hai"];
    expect(checkIntake(text, never)).toMatchObject({ save: false, followUp: ["chest"] });
    expect(checkIntake(text, never, { answer: "no" })).toMatchObject({ save: true, emergency: false });
    for (const answer of ["yes", "not_sure"] as const) {
      expect(checkIntake(text, never, { answer })).toMatchObject({ save: true, emergency: true });
    }
  });

  it("checks each answer on its own", () => {
    expect(checkIntake(["seene mein", "dard"], never).emergency).toBe(false);
    expect(checkIntake(["seene mein dard"], never).emergency).toBe(true);
  });
});

describe("the visit note", () => {
  it("needs text and takes a real date or none", () => {
    expect(noteSchema.parse({ note: " ok ", followUpDate: "" })).toEqual({ note: "ok" });
    expect(noteSchema.safeParse({ note: " " }).success).toBe(false);
    expect(noteSchema.safeParse({ note: "ok", followUpDate: "2027-13-01" }).success).toBe(false);
  });

  it.each(["NOT_COMPLETABLE", "TOO_EARLY"])("answers 409 for %s", (name) => {
    expect(errorStatus[databaseError(name)]).toBe(409);
  });
});
