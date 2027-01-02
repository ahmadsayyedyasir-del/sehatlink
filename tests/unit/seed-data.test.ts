import { describe, expect, it } from "vitest";
import examples from "../../data/symptom_examples.json";
import { demoUsers, doctors, slotTimes, specialties } from "../../scripts/seed-data";

describe("seed data", () => {
  it("uses the specialty slugs of the training data", () => {
    const trained = new Set(examples.map((example) => example.specialty));
    expect(new Set(specialties.map((specialty) => specialty.id))).toEqual(trained);
  });

  it("has three doctors per specialty, female gynecologists and one pending", () => {
    for (const { id } of specialties) {
      expect(doctors.filter((doctor) => doctor.specialty_id === id)).toHaveLength(3);
    }
    const gynecologists = doctors.filter((doctor) => doctor.specialty_id === "gynecology");
    expect(gynecologists.every((doctor) => doctor.gender === "female")).toBe(true);
    expect(doctors.filter((doctor) => doctor.status === "pending")).toHaveLength(1);
  });

  it("gives every doctor an invented licence number of their own", () => {
    for (const doctor of doctors) expect(doctor.licence_no).toMatch(/^DEMO-\d{4}$/);
    expect(new Set(doctors.map((doctor) => doctor.licence_no)).size).toBe(doctors.length);
  });

  it("links the demo doctors to approved doctors", () => {
    for (const { doctorId } of demoUsers) {
      if (doctorId) {
        expect(doctors.find((doctor) => doctor.id === doctorId)?.status).toBe("approved");
      }
    }
  });
});

describe("slotTimes", () => {
  // Friday 1 January 2027, 10:10 in Karachi.
  const now = new Date("2027-01-01T05:10:00Z");
  const slots = slotTimes(now);
  const karachi = (iso: string) => new Date(new Date(iso).getTime() + 5 * 3_600_000);

  it("gives future slots only", () => {
    expect(slots[0].starts_at).toBe("2027-01-01T05:30:00.000Z");
  });

  it("covers 14 days without Sundays", () => {
    const days = new Set(slots.map((slot) => karachi(slot.starts_at).toISOString().slice(0, 10)));
    expect(days.size).toBe(12);
    expect(slots.some((slot) => karachi(slot.starts_at).getUTCDay() === 0)).toBe(false);
  });

  it("keeps to 30 minutes within 10 to 13 and 17 to 20", () => {
    for (const slot of slots) {
      const local = karachi(slot.starts_at);
      const hour = local.getUTCHours() + local.getUTCMinutes() / 60;
      expect((hour >= 10 && hour <= 12.5) || (hour >= 17 && hour <= 19.5)).toBe(true);
      expect(Date.parse(slot.ends_at) - Date.parse(slot.starts_at)).toBe(30 * 60_000);
    }
  });
});
