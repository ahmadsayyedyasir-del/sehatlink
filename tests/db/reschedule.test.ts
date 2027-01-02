// Moving a visit and deleting a saved check, against the real Supabase project.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createPublicClient } from "../../scripts/lib/supabase";
import { createFixture, type TestUser } from "../../scripts/test-db/fixture";

const fixture = createFixture();
const DENIED = "42501";

let patientA: TestUser;
let patientB: TestUser;
let doctorA: TestUser;
let doctorAId: string;
let first: string; // patient A's visit time
let second: string; // free time of the same doctor
let takenByB: string;
let pastSlot: string;
let otherDoctors: string;
let overlapping: string; // same doctor, at the time of patient A's other visit
let usedCheck: string;
let freeCheck: string;
let visit: string;

const book = async (user: TestUser, slotId: string, checkId?: string) => {
  const { data, error } = await user.client.rpc("book_slot", {
    p_slot_id: slotId,
    p_symptom_check_id: checkId ?? null,
  });
  expect(error).toBeNull();
  return data as string;
};

const move = (user: TestUser, appointmentId: string, slotId: string) =>
  user.client.rpc("reschedule_appointment", { p_appointment_id: appointmentId, p_slot_id: slotId });

const openSlotIds = async () => {
  const from = new Date();
  const to = new Date(from.getTime() + 14 * 24 * 60 * 60_000);
  const { data, error } = await createPublicClient().rpc("get_open_slots", {
    p_doctor_id: doctorAId,
    p_from: from.toISOString(),
    p_to: to.toISOString(),
  });
  expect(error).toBeNull();
  return (data as { slot_id: string }[]).map((slot) => slot.slot_id);
};

const slotOfVisit = async () => {
  const { data, error } = await fixture.admin
    .from("appointments")
    .select("slot_id, status, symptom_check_id")
    .eq("id", visit)
    .single();
  expect(error).toBeNull();
  return data!;
};

beforeAll(async () => {
  patientA = await fixture.createUser("movea", "patient");
  patientB = await fixture.createUser("moveb", "patient");
  doctorA = await fixture.createUser("movedoctor", "doctor");
  const clinicId = await fixture.createClinic();
  doctorAId = await fixture.createDoctor(clinicId, doctorA.id, "approved");
  const otherId = await fixture.createDoctor(clinicId, null, "approved");
  first = await fixture.createSlot(doctorAId, 0);
  second = await fixture.createSlot(doctorAId, 60);
  takenByB = await fixture.createSlot(doctorAId, 120);
  overlapping = await fixture.createSlot(doctorAId, 180);
  otherDoctors = await fixture.createSlot(otherId, 240);
  pastSlot = await fixture.createSlotAt(doctorAId, new Date(Date.now() - 24 * 60 * 60_000));
  usedCheck = await fixture.createSymptomCheck(patientA.id);
  freeCheck = await fixture.createSymptomCheck(patientA.id);
  visit = await book(patientA, first, usedCheck);
  await book(patientA, await fixture.createSlot(otherId, 180));
  await book(patientB, takenByB);
});

afterAll(async () => {
  await fixture.cleanup();
});

describe("moving a visit", () => {
  it("is refused to another patient, the doctor and a visitor", async () => {
    for (const user of [patientB, doctorA]) {
      expect((await move(user, visit, second)).error?.message).toBe("NOT_FOUND");
    }
    const visitor = await createPublicClient().rpc("reschedule_appointment", {
      p_appointment_id: visit,
      p_slot_id: second,
    });
    expect(visitor.error?.code).toBe(DENIED);
    expect((await slotOfVisit()).slot_id).toBe(first);
  });

  it("refuses a taken, past, overlapping or other doctor's time and keeps the old one", async () => {
    for (const [slot, message] of [
      [takenByB, "SLOT_TAKEN"],
      [pastSlot, "SLOT_IN_PAST"],
      [overlapping, "TIME_OVERLAP"],
      [otherDoctors, "NOT_FOUND"],
    ]) {
      expect((await move(patientA, visit, slot)).error?.message).toBe(message);
    }
    expect((await slotOfVisit()).slot_id).toBe(first);
  });

  it("moves the visit, keeps its check and frees the old time", async () => {
    expect(await openSlotIds()).not.toContain(first);
    expect((await move(patientA, visit, second)).error).toBeNull();
    expect(await slotOfVisit()).toEqual({ slot_id: second, status: "booked", symptom_check_id: usedCheck });
    const open = await openSlotIds();
    expect(open).toContain(first);
    expect(open).not.toContain(second);
  });
});

describe("deleting a saved check", () => {
  const remove = (user: TestUser, id: string) =>
    user.client.from("symptom_checks").delete().eq("id", id).select("id");

  it("is refused for another patient and for a check a visit uses", async () => {
    expect((await remove(patientB, freeCheck)).data).toHaveLength(0);
    expect((await remove(patientA, usedCheck)).data).toHaveLength(0);
  });

  it("works for the patient's own unused check", async () => {
    expect((await remove(patientA, freeCheck)).data).toHaveLength(1);
  });

  it("cannot move a cancelled visit", async () => {
    expect((await patientA.client.rpc("cancel_appointment", { p_appointment_id: visit })).error).toBeNull();
    expect((await move(patientA, visit, first)).error?.message).toBe("NOT_RESCHEDULABLE");
  });
});
