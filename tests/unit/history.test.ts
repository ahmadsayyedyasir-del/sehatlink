import { describe, expect, it } from "vitest";
import { databaseError, errorStatus } from "../../lib/api/errors";
import { bookingWindow, openDay } from "../../lib/booking/days";
import { historyEntries, suggestedIds, type StoredCheck } from "../../lib/history/entries";
import { rescheduleSchema } from "../../lib/validation/booking";

describe("moving a visit", () => {
  it("needs a real slot id", () => {
    expect(rescheduleSchema.safeParse({ slotId: "d0c00000-0000-4000-8000-000000000001" }).success).toBe(true);
    for (const body of [{}, { slotId: "1" }, { slotId: 5 }, null]) {
      expect(rescheduleSchema.safeParse(body).success).toBe(false);
    }
  });

  it("answers the database's refusals with 409 or 404", () => {
    const status = (message: string) => errorStatus[databaseError(message)];
    for (const name of ["NOT_RESCHEDULABLE", "SLOT_IN_PAST", "TIME_OVERLAP", "SLOT_TAKEN"]) {
      expect(status(name), name).toBe(409);
    }
    expect(status("NOT_FOUND")).toBe(404);
    expect(errorStatus.CHECK_IN_USE).toBe(409);
  });
});

describe("the days to pick from", () => {
  const { days, end } = bookingWindow(new Date("2027-01-05T19:00:00Z"));

  it("is fourteen Pakistan days from today", () => {
    expect(days).toHaveLength(14);
    expect(days[0]).toBe("2027-01-06");
    expect(end.toISOString()).toBe("2027-01-19T19:00:00.000Z");
  });

  it("opens the chosen time's day, then the asked day, then the first free one", () => {
    const slots = [{ startsAt: "2027-01-08T05:00:00Z" }];
    expect(openDay(days, slots, { startsAt: "2027-01-10T05:00:00Z" }, "2027-01-07")).toBe("2027-01-10");
    expect(openDay(days, slots, undefined, "2027-01-07")).toBe("2027-01-07");
    expect(openDay(days, slots, undefined, "2030-01-01")).toBe("2027-01-08");
    expect(openDay(days, [], undefined, undefined)).toBe("2027-01-06");
  });
});

describe("the health record", () => {
  const check = (id: string, createdAt: string): StoredCheck => ({
    id,
    createdAt,
    text: "test",
    kind: "suggestion",
    results: [],
  });

  it("lists completed visits and checks, newest first", () => {
    const visits = [
      { status: "completed", startsAt: "2027-01-02T05:00:00Z" },
      { status: "booked", startsAt: "2027-01-09T05:00:00Z" },
      { status: "cancelled", startsAt: "2027-01-08T05:00:00Z" },
    ];
    const entries = historyEntries(visits, [check("a", "2027-01-01T05:00:00Z"), check("b", "2027-01-03T05:00:00Z")]);
    expect(entries.map((entry) => entry.at.slice(8, 10))).toEqual(["03", "02", "01"]);
    expect(entries.map((entry) => entry.type)).toEqual(["check", "visit", "check"]);
  });

  it("reads the stored suggestion, and refuses what is not one", () => {
    expect(suggestedIds([{ id: "ent", confidence: 0.4 }])).toEqual(["ent"]);
    expect(suggestedIds([])).toEqual([]);
    for (const bad of [null, "ent", [{ id: "surgery" }], [{ confidence: 1 }], { id: "ent" }]) {
      expect(suggestedIds(bad)).toBeNull();
    }
  });
});
