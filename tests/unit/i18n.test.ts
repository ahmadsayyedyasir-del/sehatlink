import { describe, expect, it } from "vitest";
import { dictionaries, direction, parseLanguage } from "../../lib/i18n";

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

  it("has every string in Urdu script", () => {
    for (const value of Object.values(dictionaries.ur)) {
      expect(value).toMatch(/[\u0600-\u06FF]/);
    }
  });
});
