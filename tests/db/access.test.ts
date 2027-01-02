// Runs against the real Supabase project. Tests run in order and share one set of rows.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createPublicClient } from "../../scripts/lib/supabase";
import { createFixture, type TestUser } from "../../scripts/test-db/fixture";
import { karachiDay } from "../../lib/time";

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

const openRecord = (user: TestUser, id: string) =>
  user.client.rpc("open_visit_record", { p_appointment_id: id });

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
  // Migration 0003: a doctor reads these two only through open_visit_record.
  const closedToDoctors = ["symptom_checks", "intake_responses"];

  it("lets the patient read the visit, and its doctor all but the check and intake", async () => {
    for (const [table, column, value] of rows()) {
      expect(await visible(patientA, table, column, value), table).toBe(1);
      const expected = closedToDoctors.includes(table) ? 0 : 1;
      expect(await visible(doctorA, table, column, value), table).toBe(expected);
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

describe("opening a visit record", () => {
  const logRows = async () => {
    const { data, error } = await fixture.admin
      .from("audit_log")
      .select("actor_id, action, entity")
      .eq("entity_id", appointmentA)
      .eq("action", "record_viewed");
    expect(error).toBeNull();
    return data!;
  };

  it("gives the visit's doctor the whole record and logs it once", async () => {
    const before = (await logRows()).length;
    const { data, error } = await openRecord(doctorA, appointmentA);
    expect(error).toBeNull();
    expect(data).toMatchObject({
      appointment: { id: appointmentA },
      patient: { fullName: "Test patienta" },
      symptomCheck: { inputText: "test only" },
      intake: { answers: { test: true } },
      visitNote: { note: "test only" },
    });
    const after = await logRows();
    expect(after).toHaveLength(before + 1);
    expect(after[0]).toEqual({ actor_id: doctorA.id, action: "record_viewed", entity: "appointment" });
  });

  it("answers NOT_FOUND to another doctor, the patient and the admin, and logs nothing", async () => {
    const before = (await logRows()).length;
    for (const user of [doctorB, patientA, patientB, adminUser]) {
      const { data, error } = await openRecord(user, appointmentA);
      expect(data).toBeNull();
      expect(error?.message).toBe("NOT_FOUND");
    }
    expect(await logRows()).toHaveLength(before);
  });

  it("cannot be run by a signed-out caller", async () => {
    const { error } = await createPublicClient().rpc("open_visit_record", { p_appointment_id: appointmentA });
    expect(error?.code).toBe(DENIED);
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
    expect((await openRecord(doctorA, cancelled)).error).toBeNull();
    const { error } = await patientB.client.rpc("cancel_appointment", {
      p_appointment_id: cancelled,
    });
    expect(error).toBeNull();
    expect((await openRecord(doctorA, cancelled)).error?.message).toBe("NOT_FOUND");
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

describe("ratings and doctor review", () => {
  const anon = createPublicClient();
  let patientC: TestUser;
  let patientD: TestUser;
  let doctorC: TestUser;
  let doctorCId: string;
  let first: string; // patient C's visit, completed
  let second: string; // patient D's visit, completed
  let open: string; // patient C's booked visit

  const rate = (user: TestUser, id: string, stars: number) =>
    user.client.rpc("rate_visit", { p_appointment_id: id, p_stars: stars });

  const average = async () => {
    const { data, error } = await anon.from("doctors").select("rating_avg, rating_count").eq("id", doctorCId).single();
    expect(error).toBeNull();
    return data;
  };

  const bookAt = async (user: TestUser, minutesFromNow: number) => {
    const start = new Date(Date.now() + minutesFromNow * 60_000);
    // A visit can be completed only from its own day in Pakistan.
    expect(karachiDay(start), "run again after midnight in Pakistan").toBe(karachiDay(new Date()));
    const slot = await fixture.createSlotAt(doctorCId, start);
    const { data, error } = await book(user, slot);
    expect(error).toBeNull();
    return data as string;
  };

  const complete = async (id: string) => {
    const { error } = await doctorC.client.rpc("complete_appointment", { p_appointment_id: id });
    expect(error).toBeNull();
  };

  beforeAll(async () => {
    patientC = await fixture.createUser("patientc", "patient");
    patientD = await fixture.createUser("patientd", "patient");
    doctorC = await fixture.createUser("doctorc", "doctor");
    doctorCId = await fixture.createDoctor(clinicId, doctorC.id, "approved");
    first = await bookAt(patientC, 2);
    second = await bookAt(patientD, 4);
    const later = await book(patientC, await fixture.createSlot(doctorCId, 0));
    expect(later.error).toBeNull();
    open = later.data as string;
  });

  it("refuses a rating before the visit is completed", async () => {
    expect((await rate(patientC, first, 5)).error?.message).toBe("NOT_COMPLETED");
    await complete(first);
    await complete(second);
  });

  it("refuses stars outside 1 to 5", async () => {
    for (const stars of [0, 6]) {
      expect((await rate(patientC, first, stars)).error?.message).toBe("INVALID_INPUT");
    }
  });

  it("refuses everyone but the visit's patient", async () => {
    for (const user of [patientD, doctorC, adminUser]) {
      expect((await rate(user, first, 5)).error?.message).toBe("NOT_FOUND");
    }
    const signedOut = await anon.rpc("rate_visit", { p_appointment_id: first, p_stars: 5 });
    expect(signedOut.error?.code).toBe(DENIED);
  });

  it("keeps one rating for a visit and the average on the doctor", async () => {
    expect((await rate(patientC, first, 5)).error).toBeNull();
    expect(await average()).toEqual({ rating_avg: 5, rating_count: 1 });
    expect((await rate(patientC, first, 4)).error).toBeNull();
    expect(await average()).toEqual({ rating_avg: 4, rating_count: 1 });
    expect((await rate(patientD, second, 1)).error).toBeNull();
    expect(await average()).toEqual({ rating_avg: 2.5, rating_count: 2 });
  });

  it("shows a patient only their own rating, and nobody else any", async () => {
    expect(await visible(patientC, "ratings", "doctor_id", doctorCId)).toBe(1);
    expect(await visible(doctorC, "ratings", "doctor_id", doctorCId)).toBe(0);
    expect(await visible(adminUser, "ratings", "doctor_id", doctorCId)).toBe(0);
    expect((await anon.from("ratings").select("stars")).error?.code).toBe(DENIED);
  });

  it("allows no direct write of a rating", async () => {
    const ratings = () => patientC.client.from("ratings");
    const inserted = await ratings().insert({ appointment_id: open, doctor_id: doctorCId, stars: 5 });
    const updated = await ratings().update({ stars: 5 }).eq("appointment_id", first);
    const removed = await ratings().delete().eq("appointment_id", first);
    for (const result of [inserted, updated, removed]) expect(result.error?.code).toBe(DENIED);
  });

  it("removes a rating with its visit and corrects the average", async () => {
    // The same delete that demo:reset does.
    const removed = await fixture.admin.from("appointments").delete().eq("id", second);
    expect(removed.error).toBeNull();
    expect(await average()).toEqual({ rating_avg: 4, rating_count: 1 });
    await fixture.admin.from("appointments").delete().eq("id", first);
    expect(await average()).toEqual({ rating_avg: null, rating_count: 0 });
  });

  const review = (user: TestUser) => user.client.rpc("list_doctors_for_review");

  it("gives the licence and approval only to an admin", async () => {
    const { data, error } = await review(adminUser);
    expect(error).toBeNull();
    const rows = data as { doctor_id: string; licence_no: string }[];
    expect(rows.find((row) => row.doctor_id === pendingDoctorId)?.licence_no).toBe("TEST-ONLY");
    for (const user of [patientC, doctorC]) {
      expect((await review(user)).error?.message).toBe("WRONG_ROLE");
    }
    expect((await anon.rpc("list_doctors_for_review")).error?.code).toBe(DENIED);
  });

  const setStatus = (user: TestUser, id: string, status: string) =>
    user.client.from("doctors").update({ status }).eq("id", id).select("id");

  it("lets only an admin approve, and records who did", async () => {
    for (const user of [patientC, doctorC]) {
      expect((await setStatus(user, pendingDoctorId, "approved")).data).toHaveLength(0);
    }
    expect((await setStatus(adminUser, pendingDoctorId, "approved")).data).toHaveLength(1);
    const { data } = await review(adminUser);
    const row = (data as { doctor_id: string; approved_at: string; approved_by_name: string }[]).find(
      (item) => item.doctor_id === pendingDoctorId,
    );
    expect(row?.approved_by_name).toBe("Test admin");
    expect(row?.approved_at).not.toBeNull();
  });

  it("stops new bookings of a rejected doctor and keeps existing visits", async () => {
    expect((await setStatus(adminUser, doctorCId, "rejected")).data).toHaveLength(1);
    const slot = await fixture.createSlot(doctorCId, 60);
    expect((await book(patientD, slot)).error?.message).toBe("NOT_FOUND");
    expect(await visible(patientC, "appointments", "id", open)).toBe(1);
  });
});
