// Everyday sentences that once got an alert or the self-harm message. They must stay quiet.
import { describe, expect, it } from "vitest";
import examples from "../../data/danger_examples.json";
import { dangerCheck } from "../../lib/triage/danger";
import model from "../../lib/triage/danger.json";
import { screen } from "../../lib/triage/emergency";

const everyday = examples.filter((row) => row.label === "ordinary" && row.round >= 5).map((row) => row.text);

describe("everyday sentences", () => {
  it.each(everyday)("gives no alert and no self-harm message: %s", (text) => {
    expect(["clear", "followUp"]).toContain(screen(text).kind);
    expect(dangerCheck(text, model).support).toBe(false);
  });

  it("asks the safety question for few of them", () => {
    const asked = everyday.filter((text) => screen(text).kind === "followUp" || dangerCheck(text, model).ask);
    expect(asked.length / everyday.length).toBeLessThanOrEqual(0.1);
  });
});
