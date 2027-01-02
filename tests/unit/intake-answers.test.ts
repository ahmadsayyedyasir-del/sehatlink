// Short answers of the intake form must be saved. "no" and "koi nahi" once got the self-harm message.
import { describe, expect, it } from "vitest";
import examples from "../../data/danger_examples.json";
import { checkIntake, isPlainAnswer } from "../../lib/intake/safety";
import { dangerCheck } from "../../lib/triage/danger";
import model from "../../lib/triage/danger.json";

const supports = (text: string) => dangerCheck(text, model).support;
// Round 9 is a test round of danger-train.ts. Here it is only used after training.
const answers = examples.filter((row) => row.round === 8 || row.round === 9).map((row) => row.text);

describe("short intake answers", () => {
  it.each(answers)("saves: %s", (text) => {
    expect(checkIntake([text], supports)).toEqual({
      save: true, crisis: false, support: false, emergency: false, followUp: null,
    });
  });

  it.each(["no", "No.", "N/A", "koi nahi", "koi allergy nahi", "کوئی الرجی نہیں"])("is plain: %s", (text) => {
    expect(isPlainAnswer(text)).toBe(true);
  });

  it.each(["penicillin", "mujhe koi nahi", "mera koi nahi", "jeena nahi", "main kuch nahi", "i am nothing", "nothing matters", "i dont want to live"])(
    "is not plain: %s",
    (text) => {
      expect(isPlainAnswer(text)).toBe(false);
    },
  );
});

describe("self-harm wording in an intake answer", () => {
  it.each(examples.filter((row) => row.label === "self_harm").map((row) => row.text))("is not saved: %s", (text) => {
    expect(isPlainAnswer(text)).toBe(false);
    expect(checkIntake(["no", text], supports).save).toBe(false);
  });
});
