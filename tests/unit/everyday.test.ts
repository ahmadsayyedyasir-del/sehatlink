// Everyday sentences that once got an alert or the self-harm message. They must stay quiet.
import { describe, expect, it } from "vitest";
import examples from "../../data/danger_examples.json";
import { dangerCheck } from "../../lib/triage/danger";
import model from "../../lib/triage/danger.json";
import { screen } from "../../lib/triage/emergency";

// Rounds 4 and 6 are the test rounds of danger-train.ts, so nothing is required of them here.
const everyday = examples.filter((row) => row.label === "ordinary" && (row.round === 5 || row.round === 7)).map((row) => row.text);

describe("everyday sentences", () => {
  it.each(everyday)("gives no alert and no self-harm message: %s", (text) => {
    expect(["clear", "followUp"]).toContain(screen(text).kind);
    expect(dangerCheck(text, model).support).toBe(false);
  });

  it("asks the safety question for few of them", () => {
    const asked = everyday.filter((text) => screen(text).kind === "followUp" || dangerCheck(text, model).ask || dangerCheck(text, model).caution);
    expect(asked.length / everyday.length).toBeLessThanOrEqual(0.1);
  });
});

// Pairs that share words. Narrowing a rule for the quiet one must not lose the other.
describe("sentences that look alike", () => {
  it.each([
    "meri beti roti nahi",
    "nai paida hui bachi roti nahi",
    "بچی روتی نہیں اور سست ہے",
    "my son is limp",
    "the child has become limp",
    "my baby is limp and pale",
    "munh ek taraf ho gaya hai",
    "ungli kat kar alag ho gayi",
    "machine mein ungli kat gayi",
    "achanak bol nahi pa raha",
    "gala beth gaya hai aur munh terha ho gaya hai",
    "haddi toot gayi hai girne se",
    "my arm broke last night",
    "i think my leg broke last night and it hurts badly",
    "my 10 year old boy broke his arm",
    "kal raat bazu ki haddi toot gayi thi bohat dard hai",
    "mera beta 10 saal ka hai us ki tang toot gayi thi kal",
    "kal haddi toot gayi thi ab bohat dard hai",
    "کل بازو کی ہڈی ٹوٹ گئی تھی اب بہت درد ہے",
    "my arm broke this morning and last year i broke my leg",
    // Nothing says that this break is old, so the alert is the safer mistake.
    "بازو کی ہڈی ٹوٹی تھی اب ہاتھ پورا نہیں کھلتا",
  ])("is an emergency: %s", (text) => {
    expect(screen(text).kind).toBe("emergency");
  });

  it.each(["bachay ka jism akar raha hai", "sabzi kaatte hue ungli kat gayi"])("asks: %s", (text) => {
    expect(screen(text).kind).toBe("followUp");
  });

  it.each([
    "mera bacha roti nahi khata",
    "meri beti roti nahi khati",
    "my son walks with a limp",
    "subah jism akar jata hai",
    "munh mein ek taraf chhala hai",
    "gala beth gaya bol nahi pa raha thand ki wajah se",
    "آواز بیٹھ گئی ہے بول نہیں پا رہا",
    "pichle saal bazu ki haddi tooti thi ab haath poora nahi khulta",
    "i broke my wrist last year and it still aches",
    "my ankle broke two years ago, stiff in the morning",
    "پچھلے سال بازو کی ہڈی ٹوٹی تھی اب ہاتھ پورا نہیں کھلتا",
  ])("gives no alert: %s", (text) => {
    expect(screen(text).kind).toBe("clear");
  });
});
