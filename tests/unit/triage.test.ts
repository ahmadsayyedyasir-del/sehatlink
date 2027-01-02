import { describe, expect, it, vi } from "vitest";
import examples from "../../data/symptom_examples.json";
import { createLimiter } from "../../lib/api/rate-limit";
import { predict, softmax, type Score } from "../../lib/triage/classifier";
import { runCheck, type CheckInput, type Classifier } from "../../lib/triage/check";
import { detectLanguage } from "../../lib/triage/language";
import { arrange } from "../../lib/triage/results";
import { chooseThreshold, groupFolds, nearestLabel, trainLogistic } from "../../lib/triage/train";
import { isUnsupported } from "../../lib/triage/unsupported";
import { urgencyOf } from "../../lib/triage/urgency";
import { symptomCheckSchema } from "../../lib/validation/symptoms";

const samples = examples.map((example) => ({ label: example.specialty, group: example.group }));

describe("groups", () => {
  it("gives every training sentence a group of one specialty", () => {
    const specialty = new Map<string, string>();
    for (const example of examples) {
      expect(example.group).toBeTruthy();
      expect(specialty.get(example.group) ?? example.specialty).toBe(example.specialty);
      specialty.set(example.group, example.specialty);
    }
  });

  it("keeps each group in one fold, with every specialty in every fold", () => {
    const folds = groupFolds(samples, 5, 2027);
    const foldOf = new Map<string, number>();
    samples.forEach(({ group }, i) => {
      expect(foldOf.get(group) ?? folds[i]).toBe(folds[i]);
      foldOf.set(group, folds[i]);
    });
    for (let fold = 0; fold < 5; fold++) {
      const labels = new Set(samples.filter((_, i) => folds[i] === fold).map((sample) => sample.label));
      expect(labels.size).toBe(10);
    }
  });

  it("makes the same folds for the same seed", () => {
    expect(groupFolds(samples, 5, 2027)).toEqual(groupFolds(samples, 5, 2027));
    expect(groupFolds(samples, 5, 1)).not.toEqual(groupFolds(samples, 5, 2027));
  });
});

describe("classifier", () => {
  const vectors = [[1, 0], [0.9, 0.1], [0, 1], [0.1, 0.9]].map((v) => Float64Array.from(v));
  const labels = [0, 0, 1, 1];

  it("learns two separate classes", () => {
    const model = trainLogistic(vectors, labels, ["a", "b"], 0.001, 300);
    expect(predict(model, [1, 0])[0].id).toBe("a");
    expect(predict(model, [0, 1])[0].id).toBe("b");
  });

  it("finds the nearest training sentence", () => {
    expect(nearestLabel(Float64Array.from([0.8, 0.2]), vectors, labels)).toBe(0);
  });

  it("gives probabilities that add up to one", () => {
    const result = softmax([1000, 1001, 999]);
    expect(result.reduce((sum, value) => sum + value, 0)).toBeCloseTo(1);
  });
});

describe("the unclear threshold", () => {
  const guesses = [
    { confidence: 0.9, correct: true },
    { confidence: 0.8, correct: true },
    { confidence: 0.4, correct: false },
    { confidence: 0.3, correct: false },
  ];

  it("is the lowest one that is right often enough", () => {
    expect(chooseThreshold(guesses, 1)).toBe(0.41);
    expect(chooseThreshold(guesses, 0.5)).toBe(0);
  });

  it("stops at 0.95 when no threshold is good enough", () => {
    expect(chooseThreshold([{ confidence: 0.99, correct: false }], 0.9)).toBe(0.95);
  });
});

const scores = (list: [string, number][]): Score[] => list.map(([id, confidence]) => ({ id, confidence }));
const ids = (result: { specialties: Score[] }) => result.specialties.map((score) => score.id);

describe("ordering the results", () => {
  const sure = scores([["cardiology", 0.8], ["ent", 0.1], ["neurology", 0.05], ["general-physician", 0.01]]);
  const unsure = scores([["cardiology", 0.2], ["ent", 0.15], ["neurology", 0.1], ["general-physician", 0.05]]);

  it("shows the top three when confident", () => {
    const result = arrange(sure, { threshold: 0.4, ageYears: 30 });
    expect(result.kind).toBe("suggestion");
    expect(ids(result)).toEqual(["cardiology", "ent", "neurology"]);
  });

  it("puts General Physician first when unsure", () => {
    const result = arrange(unsure, { threshold: 0.4 });
    expect(result.kind).toBe("unclear");
    expect(ids(result)).toEqual(["general-physician", "cardiology", "ent"]);
  });

  it("treats a score on the threshold as confident", () => {
    expect(arrange(sure, { threshold: 0.8 }).kind).toBe("suggestion");
    expect(arrange(sure, { threshold: 0.81 }).kind).toBe("unclear");
  });

  const child = [...sure, ...scores([["pediatrics", 0.001]])];

  it("puts Pediatrics first under 14", () => {
    expect(ids(arrange(child, { threshold: 0.4, ageYears: 13 }))[0]).toBe("pediatrics");
    expect(ids(arrange(child, { threshold: 0.4, ageYears: 14 }))[0]).toBe("cardiology");
    expect(ids(arrange(child, { threshold: 0.4, ageYears: 0 }))[0]).toBe("pediatrics");
  });

  it("puts Pediatrics then General Physician for an unsure result about a child", () => {
    const result = arrange([...unsure, ...scores([["pediatrics", 0.001]])], { threshold: 0.4, ageYears: 6 });
    expect(ids(result).slice(0, 2)).toEqual(["pediatrics", "general-physician"]);
  });

  it("offers no gynaecologist to a male patient", () => {
    const list = scores([["gynecology", 0.7], ["general-physician", 0.2], ["ent", 0.1]]);
    expect(ids(arrange(list, { threshold: 0.4, sex: "male" }))).not.toContain("gynecology");
    expect(ids(arrange(list, { threshold: 0.4, sex: "female" }))[0]).toBe("gynecology");
  });
});

describe("unsupported topics", () => {
  it.each([
    "I have a toothache",
    "my gums are bleeding",
    "daant mein dard hai",
    "دانت میں درد ہے",
    "my dog is not eating",
    "meri billi bimar hai",
    "میری بکری بیمار ہے",
    "what is the weather today",
    "biryani recipe",
    "کرکٹ نہیں، آج موسم کیسا ہے",
    "12345 !!",
  ])("refuses: %s", (text) => {
    expect(isUnsupported(text)).toBe(true);
  });

  it.each([
    "my dog bit me",
    "mera kutta kaat gaya",
    "it burns when I pass urine",
    "I feel anxious and cannot sleep",
    "neend nahi aati",
    "my eyes hurt after watching a movie",
    "رات کو دانت پیستا ہے",
  ])("accepts: %s", (text) => {
    expect(isUnsupported(text)).toBe(false);
  });

  it("refuses no training sentence", () => {
    expect(examples.filter((example) => isUnsupported(example.text)).map((example) => example.text)).toEqual([]);
  });
});

describe("urgency", () => {
  it.each(["I have had a fever for two days", "ulti ho rahi hai", "درد اچانک شروع ہوا", "kamar mein bohat dard hai"])(
    "is soon: %s",
    (text) => {
      expect(urgencyOf(text, { watched: false })).toBe("soon");
    },
  );

  it.each(["my hair is falling out", "baal bohat gir rahe hain", "عینک کا نمبر چیک کروانا ہے"])(
    "is routine: %s",
    (text) => {
      expect(urgencyOf(text, { watched: false })).toBe("routine");
    },
  );

  it("is soon for the very young, the old and after a follow-up", () => {
    expect(urgencyOf("a rash", { ageYears: 4, watched: false })).toBe("soon");
    expect(urgencyOf("a rash", { ageYears: 65, watched: false })).toBe("soon");
    expect(urgencyOf("a rash", { ageYears: 30, watched: true })).toBe("soon");
    expect(urgencyOf("a rash", { ageYears: 30, watched: false })).toBe("routine");
  });
});

describe("language", () => {
  it("tells the three styles apart", () => {
    expect(detectLanguage("مجھے بخار ہے")).toBe("ur");
    expect(detectLanguage("mujhe bukhar hai")).toBe("roman");
    expect(detectLanguage("I have a fever")).toBe("en");
  });
});

describe("one check", () => {
  // These tests are about saving and order. The second layer has its own in danger.test.ts.
  const safety = () => ({ ask: false, caution: false, support: false });
  const classifier: Classifier = {
    modelVersion: "test-1",
    unclearThreshold: 0.4,
    chapters: { dermatology: "L00-L99", "general-physician": "R00-R99" },
    score: async () => scores([["dermatology", 0.9], ["general-physician", 0.1]]),
  };
  const run = async (input: Partial<CheckInput>) => {
    const save = vi.fn(async () => "saved-id");
    const load = vi.fn(async () => classifier);
    const result = await runCheck(
      { text: "I have a rash", consent: true, ...input },
      { classifier: load, save, safety },
    );
    return { result, save, load };
  };

  it("saves a suggestion when the patient consented", async () => {
    const { result, save } = await run({});
    expect(result).toMatchObject({ kind: "suggestion", checkId: "saved-id", modelVersion: "test-1" });
    expect(result.specialties[0]).toEqual({ id: "dermatology", confidence: 0.9, icd10Chapter: "L00-L99" });
    expect(save).toHaveBeenCalledOnce();
  });

  it("saves nothing without consent", async () => {
    for (const text of ["I have a rash", "I cannot breathe", "I have a toothache"]) {
      const { result, save } = await run({ text, consent: false });
      expect(result.checkId).toBeNull();
      expect(save).not.toHaveBeenCalled();
    }
  });

  it("saves nothing for self-harm, even with consent and an emergency sign", async () => {
    const { result, save, load } = await run({ text: "I want to die, I cannot breathe" });
    expect(result).toMatchObject({ kind: "crisis", specialties: [], checkId: null, matchedRules: [] });
    expect(save).not.toHaveBeenCalled();
    expect(load).not.toHaveBeenCalled();
  });

  it("never asks the classifier about an emergency", async () => {
    const { result, load, save } = await run({ text: "I cannot breathe" });
    expect(result).toMatchObject({ kind: "emergency", urgency: "emergency", specialties: [] });
    expect(load).not.toHaveBeenCalled();
    expect(save).toHaveBeenCalledOnce();
  });

  it("saves nothing while the follow-up question is open", async () => {
    const { result, save, load } = await run({ text: "seene mein jalan hai" });
    expect(result).toMatchObject({ kind: "unclear", followUp: { signs: ["chest"] }, specialties: [] });
    expect(save).not.toHaveBeenCalled();
    expect(load).not.toHaveBeenCalled();
  });

  it("still gives the result when saving fails", async () => {
    const result = await runCheck(
      { text: "I cannot breathe", consent: true },
      {
        classifier: async () => classifier,
        safety,
        save: async () => {
          throw new Error("database down");
        },
      },
    );
    expect(result).toMatchObject({ kind: "emergency", checkId: null });
  });
});

describe("validation", () => {
  const ok = (value: unknown) => symptomCheckSchema.safeParse(value).success;

  it("takes 3 to 1000 characters after trimming", () => {
    expect(ok({ text: "abc" })).toBe(true);
    expect(ok({ text: "a".repeat(1000) })).toBe(true);
    for (const text of ["", "ab", "   ab   ", "a".repeat(1001)]) expect(ok({ text })).toBe(false);
  });

  it("checks age, sex and answer", () => {
    expect(ok({ text: "rash", ageYears: 0, sex: "male", answer: "not_sure", consent: true })).toBe(true);
    for (const extra of [{ ageYears: -1 }, { ageYears: 121 }, { ageYears: 2.5 }, { sex: "x" }, { answer: "maybe" }]) {
      expect(ok({ text: "rash", ...extra })).toBe(false);
    }
  });

  it("does not consent by default", () => {
    expect(symptomCheckSchema.parse({ text: "rash" }).consent).toBe(false);
  });
});

describe("rate limit", () => {
  it("allows 20 requests per 10 minutes for each address", () => {
    const allow = createLimiter(20, 600_000);
    for (let i = 0; i < 20; i++) expect(allow("a", i)).toBe(true);
    expect(allow("a", 100)).toBe(false);
    expect(allow("b", 100)).toBe(true);
    expect(allow("a", 600_000)).toBe(true);
    expect(allow("a", 600_000)).toBe(false);
  });
});
