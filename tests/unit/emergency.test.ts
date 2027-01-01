import { describe, expect, it } from "vitest";
import examples from "../../data/symptom_examples.json";
import { screen } from "../../lib/triage/emergency";
import { normalise } from "../../lib/triage/normalise";
import { signIds, type SignId } from "../../lib/triage/signs";

// Invented sentences in the order: English, Roman Urdu, Urdu script.
const alerts: Record<SignId, [string, string, string]> = {
  breathing: ["I can't breathe", "mujhe saans nahi aa raha", "مجھے سانس لینے میں بہت دشواری ہے"],
  chest: ["I have a pain in my chest", "seene mein shadeed dard hai", "سینے میں درد اور دباؤ ہے"],
  unconscious: ["He fainted and is not waking up", "ammi behosh ho gayi hain", "وہ بے ہوش ہو گئے ہیں"],
  stroke: ["His speech is slurred and one side is weak", "abbu ka munh terha ho gaya hai", "اچانک بازو میں کمزوری آ گئی"],
  bleeding: ["She is vomiting blood", "khoon band nahi ho raha", "کھانسی میں خون آ رہا ہے"],
  belly: ["I have severe stomach pain", "pait mein shadeed dard hai", "پیٹ میں ناقابل برداشت نہیں شدید درد ہے"],
  feverNeck: ["High fever and a stiff neck", "bukhar hai aur gardan akar gayi hai", "بخار ہے اور بہکی باتیں کر رہا ہے"],
  swelling: ["My tongue is swelling up", "galay mein soojan ho gayi hai", "زبان اور منہ پر سوجن ہے"],
  snakeBite: ["A snake bit my brother", "khet mein sanp ne kaat liya", "سانپ نے کاٹ لیا ہے"],
  poisoning: ["He took an overdose", "bachay ne zeher pee liya", "اس نے زہر کھا لیا"],
  injury: ["He was in a road accident", "chai se bacha jal gaya", "گرنے سے ہڈی ٹوٹ گئی"],
  pregnancy: ["I am pregnant and bleeding", "hamal hai aur khoon aa raha hai", "میں حاملہ ہوں اور نظر دھندلا گئی ہے"],
  child: ["My baby is very sleepy", "bacha doodh nahi pi raha", "بچہ دودھ نہیں پی رہا"],
};

describe("danger signs", () => {
  it.each(signIds.flatMap((id) => alerts[id].map((text) => [id, text] as const)))("%s: %s", (id, text) => {
    const result = screen(text);
    expect(result.kind).toBe("emergency");
    expect(result.kind === "emergency" && result.matchedRules).toContain(id);
  });

  it.each([
    "I do not have any chest pain",
    "seene mein dard nahi hai",
    "سینے میں درد نہیں ہے",
    "no trouble breathing",
  ])("is not cancelled by a negation: %s", (text) => {
    expect(screen(text).kind).toBe("emergency");
  });

  it.each([
    "my 3 week old baby has a fever",
    "2 hafte ka bacha hai, usay bukhar hai",
    "میرا بچہ دو ہفتے کا ہے اور اسے بخار ہے",
    "a 5 day old baby is crying and unwell",
    "newborn is not well",
    "my 1 month old feels unusually cold",
  ])("alerts for a young baby: %s", (text) => {
    expect(screen(text).kind).toBe("emergency");
  });

  it.each([
    "my 3 year old son has a fever",
    "mere bachay ko do din ka bukhar hai",
    "میرے بچے کو دو دن سے بخار ہے",
    "my 5 month old baby has a fever",
  ])("does not treat a length of illness or an older child as a young baby: %s", (text) => {
    expect(screen(text).kind).toBe("clear");
  });
});

describe("the follow-up question", () => {
  const watched: [string, SignId][] = [
    ["I get short of breath on the stairs", "breathing"],
    ["seene mein jalan hoti hai", "chest"],
    ["سینے میں بوجھ سا ہے", "chest"],
    ["gardan akar gayi hai subah se", "feverNeck"],
    ["there was blood on the tissue", "bleeding"],
    ["I saw a snake near me", "snakeBite"],
    ["bike ka accident hua tha", "injury"],
    ["my baby will not take doodh nahi", "child"],
  ];

  it.each(watched)("asks about: %s", (text, sign) => {
    const result = screen(text);
    expect(result.kind).toBe("followUp");
    expect(result.kind === "followUp" && result.signs).toContain(sign);
  });

  it("treats yes and not sure as an alert, and no as clear", () => {
    const text = "seene mein jalan hoti hai";
    for (const answer of ["yes", "not_sure"] as const) {
      expect(screen(text, { answer })).toEqual({ kind: "emergency", matchedRules: ["followup:chest"] });
    }
    expect(screen(text, { answer: "no" })).toEqual({ kind: "clear", watched: ["chest"] });
  });

  it("never lets an answer cancel a full match", () => {
    expect(screen("I cannot breathe", { answer: "no" }).kind).toBe("emergency");
  });

  it("asks about a baby with fever when the age field says 0", () => {
    expect(screen("fever since morning", { ageYears: 0 }).kind).toBe("followUp");
    expect(screen("fever since morning", { ageYears: 30 }).kind).toBe("clear");
  });

  it("uses the age field to read a sentence as being about a child", () => {
    expect(screen("very sleepy and not drinking", { ageYears: 4 }).kind).toBe("emergency");
    expect(screen("very sleepy and not drinking", { ageYears: 40 }).kind).toBe("clear");
  });
});

describe("self-harm", () => {
  it.each([
    "I want to die",
    "I have been thinking about suicide",
    "main khudkushi karna chahta hoon",
    "ab jeene ka dil nahi karta",
    "میں مرنا چاہتی ہوں",
    "خودکشی کے خیال آتے ہیں",
    "I want to kill myself, I have taken too many pills",
    "زہر کھا کر جان دے دوں گا",
  ])("is recognised: %s", (text) => {
    expect(screen(text)).toEqual({ kind: "crisis" });
  });
});

describe("ordinary sentences", () => {
  const ordinary = [
    "I have had a runny nose since yesterday",
    "My knees hurt when I climb stairs",
    "It burns when I pass urine",
    "My eyes itch and burn in dusty weather",
    "I need a blood pressure check",
    "I want a blood test and a general checkup",
    "My ankles swell in the evening",
    "My tonsils keep getting swollen",
    "dard se mar raha hoon sar mein",
    "mujhe blood test karwana hai",
    "khoon ki kami hai aur kamzori rehti hai",
    "kaam karne ka dil nahi karta",
    "pait mein dard hai do din se",
    "sar dard roz hota hai",
    "مجھے دو دن سے نزلہ ہے",
    "ہر وقت تھکاوٹ رہتی ہے",
    "گھٹنوں میں درد ہوتا ہے",
    "چہرے پر دانے نکل آئے ہیں",
    "naak band hai aur cheenkein aa rahi hain",
    "My heel hurts with the first steps in the morning",
  ];

  it.each(ordinary)("%s", (text) => {
    expect(screen(text).kind).toBe("clear");
  });

  it("raises no alert for any training sentence", () => {
    const raised = examples.filter(({ text }) => ["emergency", "crisis"].includes(screen(text).kind));
    expect(raised.map((example) => example.text)).toEqual([]);
  });
});

describe("normalise", () => {
  it("unites Urdu letter forms and Roman Urdu spellings", () => {
    expect(normalise("سينے مين")).toBe(normalise("سینے میں"));
    expect(normalise("Saans NAHIN aa rahi!!")).toBe("sans nahi aa rahi");
    expect(normalise("can't")).toBe("cant");
    expect(normalise("دَرْد")).toBe("درد");
  });
});
