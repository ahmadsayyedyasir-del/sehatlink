import { describe, expect, it } from "vitest";
import { databaseError, errorStatus } from "../../lib/api/errors";
import { splitVisits, visitState } from "../../lib/booking/group";
import { sortByNextSlot } from "../../lib/ranking/next-slot";
import { karachiDay, nextDays, startOfDay } from "../../lib/time";
import { bookingSchema, doctorFilterSchema, lenientFilters } from "../../lib/validation/booking";

describe("doctor filters", () => {
  it("accepts known values and treats empty fields as any", () => {
    const input = { specialty: "ent", area: "DHA", gender: "female", maxFee: "2000" };
    expect(doctorFilterSchema.parse(input)).toEqual({ ...input, maxFee: 2000 });
    expect(doctorFilterSchema.parse({ specialty: "", area: "", gender: "", maxFee: "" })).toEqual({});
  });

  it.each([
    { specialty: "surgery" },
    { area: "Karachi" },
    { gender: "other" },
    { maxFee: "1.5" },
    { maxFee: "-1" },
    { maxFee: "1e3" },
    { maxFee: "abc" },
  ])("refuses %j", (input) => {
    expect(doctorFilterSchema.safeParse(input).success).toBe(false);
  });

  it("drops only the bad value on the page", () => {
    expect(lenientFilters({ specialty: "ent", maxFee: "abc", area: ["DHA"] })).toEqual({ specialty: "ent" });
  });

  it("needs a real slot id", () => {
    expect(bookingSchema.safeParse({ slotId: "1" }).success).toBe(false);
  });
});

describe("sortByNextSlot", () => {
  it("puts the earliest slot first and doctors without one last, by name", () => {
    const doctor = (nameEn: string, nextSlot: string | null) => ({ nameEn, nextSlot });
    const sorted = sortByNextSlot([
      doctor("D", null),
      doctor("C", "2027-01-03T05:00:00+00:00"),
      doctor("B", null),
      doctor("A", "2027-01-02T05:00:00+00:00"),
    ]);
    expect(sorted.map((d) => d.nameEn)).toEqual(["A", "C", "B", "D"]);
  });
});

describe("days in Pakistan", () => {
  it("moves to the next day at 19:00 UTC", () => {
    expect(karachiDay("2027-01-01T18:59:00Z")).toBe("2027-01-01");
    expect(karachiDay("2027-01-01T19:00:00Z")).toBe("2027-01-02");
  });

  it("lists days across a month end and finds where a day starts", () => {
    expect(nextDays(new Date("2027-01-31T06:00:00Z"), 2)).toEqual(["2027-01-31", "2027-02-01"]);
    expect(startOfDay("2027-01-02").toISOString()).toBe("2027-01-01T19:00:00.000Z");
  });
});

describe("visits", () => {
  const now = new Date("2027-01-05T00:00:00Z");
  const visit = (status: "booked" | "cancelled" | "completed", startsAt: string) => ({ status, startsAt });

  it("calls a passed booking awaiting update", () => {
    expect(visitState(visit("booked", "2027-01-04T00:00:00Z"), now)).toBe("awaiting");
  });

  it("splits upcoming from past and orders them", () => {
    const later = visit("booked", "2027-01-09T00:00:00Z");
    const soon = visit("booked", "2027-01-06T00:00:00Z");
    const cancelled = visit("cancelled", "2027-01-08T00:00:00Z");
    const done = visit("completed", "2027-01-01T00:00:00Z");
    expect(splitVisits([later, done, soon, cancelled], now)).toEqual({
      upcoming: [soon, later],
      past: [cancelled, done],
    });
  });
});

describe("database errors", () => {
  it.each([
    ["SLOT_TAKEN", 409],
    ["TIME_OVERLAP", 409],
    ["SLOT_IN_PAST", 409],
    ["NOT_CANCELLABLE", 409],
    ["NOT_FOUND", 404],
    ["NOT_A_PATIENT", 403],
  ])("%s answers %i", (message, status) => {
    expect(errorStatus[databaseError(message)]).toBe(status);
  });

  it("hides anything else", () => {
    expect(databaseError('duplicate key value violates constraint "x"')).toBe("UNEXPECTED");
    expect(databaseError("toString")).toBe("UNEXPECTED");
  });
});
