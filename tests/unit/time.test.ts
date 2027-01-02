import { describe, expect, it } from "vitest";
import { formatTime } from "../../lib/time";

// Pakistan is five hours ahead of UTC.
const at = (karachi: string) => new Date(`2027-01-04T${karachi}:00+05:00`).toISOString();
const plain = (text: string) => text.replace(/[\u2066-\u2069]/g, "");

describe("Urdu times", () => {
  it.each([
    ["00:00", "رات 12:00"],
    ["04:59", "رات 4:59"],
    ["05:00", "صبح 5:00"],
    ["11:59", "صبح 11:59"],
    ["12:00", "دوپہر 12:00"],
    ["15:59", "دوپہر 3:59"],
    ["16:00", "شام 4:00"],
    ["18:59", "شام 6:59"],
    ["19:00", "رات 7:00"],
    ["23:30", "رات 11:30"],
  ])("shows %s as %s", (karachi, shown) => {
    expect(plain(formatTime(at(karachi), "ur"))).toBe(shown);
  });
});

describe("English times", () => {
  it("keep AM and PM", () => {
    expect(plain(formatTime(at("10:30"), "en"))).toMatch(/^10:30\s?am$/i);
    expect(plain(formatTime(at("17:00"), "en"))).toMatch(/^5:00\s?pm$/i);
  });
});
