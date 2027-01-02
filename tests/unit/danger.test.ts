// Rounds 1 to 3 were used to write the rules, so these tests show that the rules still know
// those sentences. They say nothing about new ones.
import { describe, expect, it, vi } from "vitest";
import examples from "../../data/danger_examples.json";
import { runCheck, type CheckInput, type Classifier, type Safety } from "../../lib/triage/check";
import { dangerCheck } from "../../lib/triage/danger";
import model from "../../lib/triage/danger.json";
import { screen } from "../../lib/triage/emergency";

const known = (label: string) => examples.filter((row) => row.round < 4 && row.label === label);

describe("the rules on rounds 1 to 3", () => {
  it.each(known("danger").map((row) => row.text))("is not clear: %s", (text) => {
    expect(screen(text).kind).not.toBe("clear");
  });

  it.each(known("self_harm").map((row) => row.text))("is a crisis: %s", (text) => {
    expect(screen(text)).toEqual({ kind: "crisis" });
  });
});

const classifier: Classifier = {
  modelVersion: "test-1",
  unclearThreshold: 0.4,
  chapters: { dermatology: "L00-L99" },
  score: async () => [{ id: "dermatology", confidence: 0.9 }],
};

const asks: Safety = () => ({ ask: true, caution: false, support: false });
const supports: Safety = () => ({ ask: false, caution: false, support: true });

async function run(input: Partial<CheckInput>, safety: Safety | undefined, broken = false) {
  const save = vi.fn(async () => "saved-id");
  const load = vi.fn(async () => {
    if (broken) throw new Error("no model");
    return classifier;
  });
  const result = await runCheck({ text: "I have a rash", consent: true, ...input }, { classifier: load, save, safety });
  return { result, save, load };
}

describe("the general question", () => {
  it("is asked when the rules are clear and the second layer is worried", async () => {
    const { result, save, load } = await run({}, asks);
    expect(result).toMatchObject({ kind: "unclear", followUp: { signs: [] }, specialties: [] });
    expect(save).not.toHaveBeenCalled();
    expect(load).not.toHaveBeenCalled();
  });

  it.each(["yes", "not_sure"] as const)("gives an alert for %s", async (answer) => {
    const { result } = await run({ answer }, asks);
    expect(result).toMatchObject({ kind: "emergency", matchedRules: ["model:danger"], followUp: null });
  });

  it("keeps a yes even if the second layer no longer worries", async () => {
    const { result } = await run({ answer: "yes" }, () => ({ ask: false, caution: false, support: false }));
    expect(result.kind).toBe("emergency");
  });

  it("goes on to the normal result for no, and asks nothing more", async () => {
    const { result, save } = await run({ answer: "no" }, asks);
    expect(result).toMatchObject({ kind: "suggestion", followUp: null, checkId: "saved-id" });
    expect(save).toHaveBeenCalledOnce();
  });

  it("asks the sign question first when a word is watched", async () => {
    const text = "seene mein jalan hai";
    expect((await run({ text }, asks)).result.followUp).toEqual({ signs: ["chest"] });
    // That answer was the one question.
    expect((await run({ text, answer: "no" }, asks)).result).toMatchObject({ kind: "suggestion", followUp: null });
  });

  it("changes no alert and no crisis", async () => {
    expect((await run({ text: "I cannot breathe" }, asks)).result.matchedRules).toEqual(["breathing"]);
    expect((await run({ text: "I want to die" }, asks)).result).toMatchObject({ kind: "crisis", support: false });
  });

  it("comes before the unsupported answer", async () => {
    expect((await run({ text: "I have a toothache" }, asks)).result.followUp).toEqual({ signs: [] });
  });

  it("works when the sentence model fails to load", async () => {
    expect((await run({}, asks, true)).result.followUp).toEqual({ signs: [] });
    expect((await run({ answer: "yes" }, asks, true)).result.kind).toBe("emergency");
  });
});

const cautions: Safety = () => ({ ask: false, caution: true, support: false });

describe("the question above the result", () => {
  it("comes with the result, which is saved as usual", async () => {
    const { result } = await run({}, cautions);
    expect(result).toMatchObject({ kind: "suggestion", caution: true, followUp: null, checkId: "saved-id" });
  });

  it.each(["yes", "not_sure"] as const)("gives an alert for %s", async (answer) => {
    const { result } = await run({ answer }, cautions);
    expect(result).toMatchObject({ kind: "emergency", matchedRules: ["model:danger"], caution: false });
  });

  it("is not shown again after an answer, or beside an alert or another question", async () => {
    expect((await run({ answer: "no" }, cautions)).result).toMatchObject({ kind: "suggestion", caution: false });
    expect((await run({ text: "I cannot breathe" }, cautions)).result.caution).toBe(false);
    expect((await run({ text: "I want to die" }, cautions)).result.caution).toBe(false);
    expect((await run({ text: "seene mein jalan hai" }, cautions)).result.caution).toBe(false);
  });

  it("is still shown when the sentence model fails", async () => {
    expect((await run({}, cautions, true)).result).toMatchObject({ kind: "unclear", caution: true, specialties: [] });
  });
});

describe("the support flag", () => {
  it.each([
    ["a normal result", "I have a rash", "suggestion"],
    ["an unsupported text", "I have a toothache", "unsupported"],
    ["a follow-up question", "seene mein jalan hai", "unclear"],
    ["an alert, which stays", "I cannot breathe", "emergency"],
  ])("is added to %s, and nothing is saved despite consent", async (_, text, kind) => {
    const { result, save } = await run({ text }, supports);
    expect(result).toMatchObject({ kind, support: true, checkId: null });
    expect(save).not.toHaveBeenCalled();
  });

  it("is still shown when the sentence model fails", async () => {
    const { result, save } = await run({}, supports, true);
    expect(result).toMatchObject({ kind: "unclear", support: true, specialties: [] });
    expect(save).not.toHaveBeenCalled();
  });

  it("does not hide a model failure otherwise", async () => {
    await expect(run({}, () => ({ ask: false, caution: false, support: false }), true)).rejects.toThrow("no model");
  });
});

describe("the trained second layer", () => {
  it("is used when nothing else is given", async () => {
    // Any sentence the rules miss and the trained layer catches.
    const found = examples.find((row) => screen(row.text).kind === "clear" && dangerCheck(row.text, model).ask);
    expect(found).toBeDefined();
    const { result } = await run({ text: found!.text }, undefined);
    expect(result.followUp).toEqual({ signs: [] });
  });
});
