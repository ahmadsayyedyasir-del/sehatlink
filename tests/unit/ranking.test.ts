import { describe, expect, it } from "vitest";
import { centreOf, formatNear, parseNear } from "../../lib/ranking/location";
import { distanceKm, rankDoctors, type Point } from "../../lib/ranking/score";
import { holdable, parseHeld, readHeld } from "../../lib/triage/held";
import type { CheckResult } from "../../lib/triage/check";
import { checkParam, withCheck } from "../../lib/validation/booking";

const now = new Date("2027-01-01T00:00:00Z");
const inDays = (days: number) => new Date(now.getTime() + days * 86_400_000).toISOString();
const here: Point = { latitude: 31.5, longitude: 74.35 };
/** 0.09 degrees of latitude is about 10 km. */
const north = (degrees: number): Point => ({ latitude: 31.5 + degrees, longitude: 74.35 });

const doctor = (nameEn: string, days: number | null, location = here, ratingAvg: number | null = null, ratingCount = 0) => ({
  nameEn,
  ratingAvg,
  ratingCount,
  nextSlot: days === null ? null : inDays(days),
  location,
});
const rank = (list: ReturnType<typeof doctor>[], near: Point | null = null, bySpecialty = true) =>
  rankDoctors(list, { now, near, bySpecialty });
const names = (list: { nameEn: string }[]) => list.map((d) => d.nameEn);

describe("distance", () => {
  it("is zero at the same place and about 111 km for one degree of latitude", () => {
    expect(distanceKm(here, here)).toBe(0);
    expect(distanceKm(here, north(1))).toBeCloseTo(111.2, 0);
  });
});

describe("ranking", () => {
  // A doctor with no rating counts as 3.5 stars: (3.5 - 1) / 4.
  const unrated = 0.625;

  it("shares the weights between free time and rating without a location", () => {
    const [first] = rank([doctor("A", 7)]);
    expect(first.score).toBeCloseTo((0.5 * 0.5 + 0.2 * unrated) / 0.7);
    expect(first.reasons).toEqual({ nextSlot: inDays(7), distanceKm: null, rating: null });
  });

  it("weights availability 50, distance 30 and rating 20", () => {
    const [first] = rank([doctor("A", 7, north(0.09), 5, 5)], here);
    // Half of 14 days, about 10 of 20 km, and five 5-star ratings smoothed to 4.25.
    expect(first.score).toBeCloseTo(0.5 * 0.5 + 0.3 * 0.5 + 0.2 * ((4.25 - 1) / 4), 2);
    expect(first.reasons.distanceKm).toBeCloseTo(10, 0);
  });

  it("gives the rating as a reason only when there is one", () => {
    expect(rank([doctor("A", 7, here, 4.5, 2)])[0].reasons.rating).toEqual({ average: 4.5, count: 2 });
    expect(rank([doctor("A", 7)])[0].reasons.rating).toBeNull();
  });

  it("puts the better rated of two otherwise equal doctors first", () => {
    const list = [doctor("Low", 2, here, 2, 3), doctor("New", 2), doctor("High", 2, here, 5, 3)];
    expect(names(rank(list))).toEqual(["High", "New", "Low"]);
  });

  it("does not let one 5-star rating beat many good ones", () => {
    const list = [doctor("One", 2, here, 5, 1), doctor("Many", 2, here, 4.6, 40)];
    expect(names(rank(list))).toEqual(["Many", "One"]);
  });

  it("lets a near clinic beat a slightly earlier far one", () => {
    const list = [doctor("Far", 1, north(0.18)), doctor("Near", 2)];
    expect(names(rank(list))).toEqual(["Far", "Near"]);
    expect(names(rank(list, here))).toEqual(["Near", "Far"]);
  });

  it("never lets a late or far doctor go below the rating part", () => {
    const [first] = rank([doctor("A", 30, north(1))], here);
    expect(first.score).toBeCloseTo(0.2 * unrated);
  });

  it("counts no free time as no availability, and puts it last among equals", () => {
    expect(rank([doctor("A", null)])[0].score).toBeCloseTo((0.2 * unrated) / 0.7);
    expect(names(rank([doctor("None", null), doctor("Late", 20)]))).toEqual(["Late", "None"]);
  });

  it("orders equal scores by free time, then name", () => {
    expect(names(rank([doctor("C", 20), doctor("B", 15), doctor("A", 20)]))).toEqual(["B", "A", "C"]);
  });

  it("orders by free time and gives no score without a specialty", () => {
    const list = rank([doctor("Near", 2), doctor("Far", 1, north(0.18))], here, false);
    expect(names(list)).toEqual(["Far", "Near"]);
    expect(list.map((d) => d.score)).toEqual([null, null]);
    expect(list[0].reasons.distanceKm).toBeCloseTo(20, 0);
  });
});

describe("the location cookie", () => {
  it("is rounded to about 1 km", () => {
    expect(formatNear({ latitude: 31.512345, longitude: 74.347891 })).toBe("31.51_74.35");
    expect(parseNear("31.51_74.35")).toEqual({ latitude: 31.51, longitude: 74.35 });
  });

  it.each([undefined, "", "31.512345_74.35", "31.51,74.35", "91.00_74.35", "31.51_181.00", "a_b"])(
    "ignores %s",
    (value) => expect(parseNear(value)).toBeNull(),
  );

  it("finds the middle of an area", () => {
    expect(centreOf([north(0), north(1)])).toEqual({ latitude: 32, longitude: 74.35 });
    expect(centreOf([])).toBeNull();
  });
});

describe("the held check", () => {
  const held = { text: "knee pain", age: "", sex: "", heldAt: now.getTime() };
  const raw = JSON.stringify(held);

  it("lasts 30 minutes", () => {
    expect(readHeld(raw, now.getTime() + 29 * 60_000)).toEqual(held);
    expect(readHeld(raw, now.getTime() + 30 * 60_000)).toBeNull();
  });

  it.each([null, "", "not json", "{}", JSON.stringify({ ...held, sex: "x" })])("ignores %s", (value) => {
    expect(parseHeld(value)).toBeNull();
  });

  const result = (change: Partial<CheckResult>) =>
    ({ kind: "suggestion", support: false, followUp: null, ...change }) as CheckResult;

  it.each(["suggestion", "unclear", "unsupported"] as const)("may hold %s", (kind) => {
    expect(holdable(result({ kind }))).toBe(true);
  });

  it.each([
    { kind: "emergency" },
    { kind: "crisis" },
    { support: true },
    { followUp: { signs: [] } },
  ] satisfies Partial<CheckResult>[])("never holds %j", (change) => {
    expect(holdable(result(change))).toBe(false);
  });
});

describe("the check carried to booking", () => {
  const id = "3f2b8c1e-9d4a-4b7e-8a2f-1c5d6e7f8a9b";

  it("keeps only a real id", () => {
    expect(checkParam(id)).toBe(id);
    for (const value of [undefined, "", "1", `${id}x`, [id]]) expect(checkParam(value)).toBeUndefined();
  });

  it("is added to an address only when there is one", () => {
    expect(withCheck("/doctors", id)).toBe(`/doctors?check=${id}`);
    expect(withCheck("/doctors?specialty=ent", id)).toBe(`/doctors?specialty=ent&check=${id}`);
    expect(withCheck("/doctors", undefined)).toBe("/doctors");
  });
});
