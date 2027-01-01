// Runs against the real Supabase project. Tests run in order and share one set of rows.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createPublicClient } from "../../scripts/lib/supabase";
import { createFixture, type TestUser } from "../../scripts/test-db/fixture";

const fixture = createFixture();
const DENIED = "42501";

let patientA: TestUser;
let patientB: TestUser;
let doctorA: TestUser;
let doctorB: TestUser;
let adminUser: TestUser;
let clinicId: string;
let doctorAId: string;
let doctorBId: string;
let pendingDoctorId: string;
let slot1: string; // doctor A, first time
let slot2: string; // doctor A, later time
let slot3: string; // doctor B, same time as slot1
let slot4: string; // doctor A, used for the race
let usedCheck: string;
let freeCheck: string;
let appointmentA: string;

const book = (user: TestUser, slotId: string, checkId?: string) =>
  user.client.rpc("book_slot", { p_slot_id: slotId, p_symptom_check_id: checkId ?? null });

/** The number of rows a user can see. A refused read counts as a failure of the test. */
async function visible(user: TestUser, table: string, column: string, value: string) {
  const { data, error } = await user.client.from(table).select("*").eq(column, value);
  expect(error).toBeNull();
  return data!.length;
}

beforeAll(async () => {
  patientA = await fixture.createUser("patienta", "patient");
  patientB = await fixture.createUser("patientb", "patient");
  doctorA = await fixture.createUser("doctora", "doctor");
  doctorB = await fixture.createUser("doctorb", "doctor");
  adminUser = await fixture.createUser("admin", "admin");
  clinicId = await fixture.createClinic();
  doctorAId = await fixture.createDoctor(clinicId, doctorA.id, "approved");
  doctorBId = await fixture.createDoctor(clinicId, doctorB.id, "approved");
  pendingDoctorId = await fixture.createDoctor(clinicId, null, "pending");
  slot1 = await fixture.createSlot(doctorAId, 0);
  slot2 = await fixture.createSlot(doctorAId, 60);
  slot3 = await fixture.createSlot(doctorBId, 0);
  slot4 = await fixture.createSlot(doctorAId, 120);
  usedCheck = await fixture.createSymptomCheck(patientA.id);
  freeCheck = await fixture.createSymptomCheck(patientA.id);
});

afterAll(async () => {
  await fixture.cleanup();
});

describe("booking", () => {
  it("books a slot with the patient's own symptom check", async () => {
    const { data, error } = await book(patientA, slot1, usedCheck);
    expect(error).toBeNull();
    appointmentA = data as string;
  });

  it("refuses a taken slot", async () => {
    const { error } = await book(patientB, slot1);
    expect(error?.message).toBe("SLOT_TAKEN");
  });

  it("refuses another patient's symptom check", async () => {
    const { error } = await book(patientB, slot2, freeCheck);
    expect(error?.message).toBe("NOT_FOUND");
  });

  it("refuses a second visit at an overlapping time", async () => {
    const { error } = await book(patientA, slot3);
    expect(error?.message).toBe("TIME_OVERLAP");
  });

  it("refuses overlapping slots for one doctor", async () => {
    await expect(fixture.createSlot(doctorAId, 15)).rejects.toThrow("slots_no_overlap");
  });

  it("refuses booking by a doctor or an admin", async () => {
    for (const user of [doctorB, adminUser]) {
      const { error } = await book(user, slot2);
      expect(error?.message).toBe("NOT_A_PATIENT");
    }
  });

  it("gives exactly one success to two parallel bookings", async () => {
    const results = await Promise.all([book(patientA, slot4), book(patientB, slot4)]);
    const failures = results.filter((result) => result.error);
    expect(failures).toHaveLength(1);
    expect(failures[0].error?.message).toBe("SLOT_TAKEN");
  });

  it("allows no direct insert of an appointment", async () => {
    const { error } = await patientA.client
      .from("appointments")
      .insert({ slot_id: slot2, patient_id: patientA.id, doctor_id: doctorAId });
    expect(error?.code).toBe(DENIED);
  });
});

describe("patients and doctors see their own rows only", () => {
  beforeAll(async () => {
    const intake = await patientA.client
      .from("intake_responses")
      .insert({ appointment_id: appointmentA, answers: { test: true } });
    expect(intake.error).toBeNull();
    const note = await doctorA.client
      .from("visit_notes")
      .insert({ appointment_id: appointmentA, doctor_id: doctorAId, note: "test only" });
    expect(note.error).toBeNull();
  });

  const rows = () => [
    ["profiles", "id", patientA.id],
    ["symptom_checks", "id", usedCheck],
    ["appointments", "id", appointmentA],
    ["intake_responses", "appointment_id", appointmentA],
  ] as const;

  it("lets the patient and the visit's doctor read the visit", async () => {
    for (const [table, column, value] of rows()) {
      expect(await visible(patientA, table, column, value), table).toBe(1);
      expect(await visible(doctorA, table, column, value), table).toBe(1);
    }
    expect(await visible(doctorA, "visit_notes", "appointment_id", appointmentA)).toBe(1);
  });

  it("hides them from another patient and another doctor", async () => {
    for (const [table, column, value] of rows()) {
      expect(await visible(patientB, table, column, value), table).toBe(0);
      expect(await visible(doctorB, table, column, value), table).toBe(0);
    }
    expect(await visible(patientB, "visit_notes", "appointment_id", appointmentA)).toBe(0);
    expect(await visible(doctorB, "visit_notes", "appointment_id", appointmentA)).toBe(0);
  });

  it("shows the note to the patient only after completion", async () => {
    expect(await visible(patientA, "visit_notes", "appointment_id", appointmentA)).toBe(0);
    // The function refuses a future visit, so the setup client changes the status.
    const done = await fixture.admin
      .from("appointments")
      .update({ status: "completed" })
      .eq("id", appointmentA);
    expect(done.error).toBeNull();
    expect(await visible(patientA, "visit_notes", "appointment_id", appointmentA)).toBe(1);
    expect(await visible(patientB, "visit_notes", "appointment_id", appointmentA)).toBe(0);
  });

  it("hides everything private from the admin", async () => {
    for (const table of ["appointments", "symptom_checks", "intake_responses", "visit_notes"]) {
      const { data, error } = await adminUser.client.from(table).select("*");
      expect(error, table).toBeNull();
      expect(data, table).toHaveLength(0);
    }
  });
});

describe("symptom checks", () => {
  it("cannot be inserted by a patient", async () => {
    const { error } = await patientA.client.from("symptom_checks").insert({
      patient_id: patientA.id,
      input_text: "forged",
      language: "en",
      kind: "suggestion",
      consented_at: new Date().toISOString(),
    });
    expect(error?.code).toBe(DENIED);
  });

  const remove = (user: TestUser, id: string) =>
    user.client.from("symptom_checks").delete().eq("id", id).select("id");

  it("cannot be deleted while a visit uses it, or by another patient", async () => {
    expect((await remove(patientA, usedCheck)).data).toHaveLength(0);
    expect((await remove(patientB, freeCheck)).data).toHaveLength(0);
    expect(await visible(patientA, "symptom_checks", "patient_id", patientA.id)).toBe(2);
  });

  it("can be deleted by its patient when free", async () => {
    expect((await remove(patientA, freeCheck)).data).toHaveLength(1);
  });
});

describe("cancelling", () => {
  let cancelled: string;
  let attached: string;

  beforeAll(async () => {
    attached = await fixture.createSymptomCheck(patientB.id);
    const booked = await book(patientB, slot2, attached);
    expect(booked.error).toBeNull();
    cancelled = booked.data as string;
    const intake = await patientB.client
      .from("intake_responses")
      .insert({ appointment_id: cancelled, answers: {} });
    expect(intake.error).toBeNull();
  });

  it("is refused to anyone but the patient", async () => {
    const { error } = await patientA.client.rpc("cancel_appointment", {
      p_appointment_id: cancelled,
    });
    expect(error?.message).toBe("NOT_FOUND");
  });

  it("removes the doctor's access to the check and the intake", async () => {
    expect(await visible(doctorA, "symptom_checks", "id", attached)).toBe(1);
    expect(await visible(doctorA, "intake_responses", "appointment_id", cancelled)).toBe(1);
    const { error } = await patientB.client.rpc("cancel_appointment", {
      p_appointment_id: cancelled,
    });
    expect(error).toBeNull();
    expect(await visible(doctorA, "symptom_checks", "id", attached)).toBe(0);
    expect(await visible(doctorA, "intake_responses", "appointment_id", cancelled)).toBe(0);
  });

  it("lets the slot be booked again", async () => {
    const { error } = await book(patientA, slot2);
    expect(error).toBeNull();
  });
});

describe("roles", () => {
  it("makes a patient of a sign-up that asks to be admin", async () => {
    const user = await fixture.signUp("intruder", { role: "admin", full_name: "Intruder" });
    const { data, error } = await fixture.admin.from("profiles").select("role").eq("id", user.id);
    expect(error).toBeNull();
    expect(data).toEqual([{ role: "patient" }]);
  });

  it("lets nobody change their own role", async () => {
    for (const user of [patientA, doctorA, adminUser]) {
      const { error } = await user.client
        .from("profiles")
        .update({ role: "admin" })
        .eq("id", user.id);
      expect(error?.code).toBe(DENIED);
    }
  });
});

describe("the public", () => {
  const anon = createPublicClient();

  it("reads approved doctors and no pending ones", async () => {
    const { data, error } = await anon.from("doctors").select("id").eq("clinic_id", clinicId);
    expect(error).toBeNull();
    const ids = data!.map((row) => row.id);
    expect(ids).toHaveLength(2);
    expect(ids).toContain(doctorAId);
    expect(ids).toContain(doctorBId);
    expect(ids).not.toContain(pendingDoctorId);
  });

  it.each([
    ["doctors", "licence_no"],
    ["profiles", "id"],
    ["slots", "id"],
  ])("cannot read %s.%s", async (table, column) => {
    const { error } = await anon.from(table).select(column);
    expect(error?.code).toBe(DENIED);
  });
});
