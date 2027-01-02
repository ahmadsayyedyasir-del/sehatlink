import { describe, expect, it } from "vitest";
import { buildReminders } from "../../lib/visits/reminders";

// 3:00 pm on 5 January in Pakistan.
const now = new Date("2027-01-05T10:00:00Z");
const hours = (count: number) => new Date(now.getTime() + count * 3_600_000).toISOString();

type Status = "booked" | "cancelled" | "completed" | "missed";
const visit = (id: string, status: Status, startsAt: string, doctor = "d1") => ({
  id,
  status,
  startsAt,
  doctor: { id: doctor },
});
const done = visit("old", "completed", "2026-11-01T05:00:00Z");
const noteFor = (followUpDate: string | null, id = "old") => new Map([[id, { followUpDate }]]);
const none = new Set<string>();

const kinds = (...args: Parameters<typeof buildReminders>) => buildReminders(...args).map((r) => r.kind);
const followUp = (date: string, others: ReturnType<typeof visit>[] = [], at = now) =>
  kinds([done, ...others], noteFor(date), none, at);

describe("reminders of a coming visit", () => {
  it.each([
    [47, ["visit"]],
    [48, ["visit"]],
    [49, []],
    [0, []],
    [-1, []],
  ])("a booked visit %i hours from now gives %j", (wait, expected) => {
    expect(kinds([visit("a", "booked", hours(wait))], new Map(), none, now)).toEqual(expected);
  });

  it.each(["cancelled", "completed", "missed"] as const)("says nothing about a %s visit", (status) => {
    expect(kinds([visit("a", status, hours(5))], new Map(), none, now)).toEqual([]);
  });

  it("says whether the form is filled", () => {
    const visits = [visit("a", "booked", hours(5)), visit("b", "booked", hours(6))];
    expect(buildReminders(visits, new Map(), new Set(["b"]), now)).toMatchObject([
      { visit: { id: "a" }, intakeMissing: true },
      { visit: { id: "b" }, intakeMissing: false },
    ]);
  });
});

describe("follow-up reminders", () => {
  it.each([
    ["2027-01-09", []], // four days ahead
    ["2027-01-08", ["followUp"]], // three days ahead
    ["2027-01-05", ["followUp"]],
    ["2026-12-06", ["followUp"]], // thirty days ago
    ["2026-12-05", []], // thirty-one days ago
  ])("for %s gives %j", (date, expected) => {
    expect(followUp(date)).toEqual(expected);
  });

  it("says that a past date has passed, and not that today has", () => {
    const passed = (date: string) => buildReminders([done], noteFor(date), none, now)[0];
    expect(passed("2027-01-04")).toMatchObject({ passed: true });
    expect(passed("2027-01-05")).toMatchObject({ passed: false });
  });

  it("is quiet without a note, a date or a completed visit", () => {
    expect(kinds([done], new Map(), none, now)).toEqual([]);
    expect(kinds([done], noteFor(null), none, now)).toEqual([]);
    expect(kinds([{ ...done, status: "missed" }], noteFor("2027-01-05"), none, now)).toEqual([]);
  });

  it.each([
    ["booked", "d1", []],
    ["completed", "d1", []],
    ["cancelled", "d1", ["followUp"]],
    ["missed", "d1", ["followUp"]],
    ["booked", "d2", ["followUp"]],
  ] as const)("with a later %s visit of doctor %s gives %j", (status, doctor, expected) => {
    const later = visit("later", status, "2026-12-20T05:00:00Z", doctor);
    expect(followUp("2027-01-05", [later])).toEqual(expected);
  });

  it("does not count an earlier visit with the same doctor", () => {
    const earlier = visit("before", "completed", "2026-10-01T05:00:00Z");
    expect(followUp("2027-01-05", [earlier])).toEqual(["followUp"]);
  });

  it("changes the day at midnight in Pakistan, not in UTC", () => {
    // 11:59 pm and 12:00 am in Pakistan.
    const before = new Date("2027-01-05T18:59:00Z");
    const after = new Date("2027-01-05T19:00:00Z");
    expect(followUp("2027-01-09", [], before)).toEqual([]);
    expect(followUp("2027-01-09", [], after)).toEqual(["followUp"]);
    expect(followUp("2026-12-06", [], before)).toEqual(["followUp"]);
    expect(followUp("2026-12-06", [], after)).toEqual([]);
  });
});

it("lists the soonest first", () => {
  const visits = [visit("soon", "booked", hours(30), "d2"), done, visit("sooner", "booked", hours(2), "d3")];
  const list = buildReminders(visits, noteFor("2027-01-07"), none, now);
  expect(list.map((r) => r.visit.id)).toEqual(["sooner", "soon", "old"]);
});
