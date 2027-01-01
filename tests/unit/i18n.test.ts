import { describe, expect, it } from "vitest";
import { dictionaries, direction, parseLanguage } from "../../lib/i18n";

/** Every string in a dictionary with its dotted key. */
function entries(value: object, prefix = ""): [string, string][] {
  return Object.entries(value).flatMap(([key, child]) =>
    typeof child === "string" ? [[prefix + key, child]] : entries(child, `${prefix}${key}.`),
  );
}

describe("i18n", () => {
  it("defaults to English for a missing or unknown cookie", () => {
    for (const value of [undefined, "", "fr", "UR"]) {
      expect(parseLanguage(value)).toBe("en");
    }
    expect(parseLanguage("ur")).toBe("ur");
  });

  it("writes Urdu right to left", () => {
    expect(direction("ur")).toBe("rtl");
    expect(direction("en")).toBe("ltr");
  });

  it("has the same keys in both languages", () => {
    const keys = (language: "en" | "ur") => entries(dictionaries[language]).map(([key]) => key);
    expect(keys("ur").sort()).toEqual(keys("en").sort());
  });

  it("has every string in Urdu script", () => {
    for (const [key, value] of entries(dictionaries.ur)) {
      expect(value, key).toMatch(/[\u0600-\u06FF]/);
    }
  });
});
