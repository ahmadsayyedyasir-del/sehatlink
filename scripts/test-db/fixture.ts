// Temporary users and rows for the database tests. It remembers every id it
// creates and deletes those rows only.
import { randomBytes, randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { check, createAdminClient, createPublicClient } from "../lib/supabase";

export type Role = "patient" | "doctor" | "admin";
export type TestUser = { id: string; client: SupabaseClient };

export function createFixture() {
  const admin = createAdminClient();
  // Letters only, because specialty ids allow nothing else.
  const run = [...randomBytes(8)].map((byte) => String.fromCharCode(97 + (byte % 26))).join("");
  const password = `Test-${randomUUID()}`;
  const userIds: string[] = [];
  const clinicIds: string[] = [];
  const doctorIds: string[] = [];
  const slotIds: string[] = [];
  const checkIds: string[] = [];
  const specialtyId = `test-${run}`;
  let specialtyCreated = false;

  const email = (label: string) => `test.${run}.${label}@example.com`;

  async function signIn(address: string): Promise<SupabaseClient> {
    const client = createPublicClient();
    check(await client.auth.signInWithPassword({ email: address, password }), "sign in");
    return client;
  }

  return {
    admin,

    async createUser(label: string, role: Role): Promise<TestUser> {
      const created = check(
        await admin.auth.admin.createUser({
          email: email(label),
          password,
          email_confirm: true,
          user_metadata: { full_name: `Test ${label}` },
        }),
        "create user",
      );
      const id = created.data.user!.id;
      userIds.push(id);
      if (role !== "patient") {
        check(await admin.from("profiles").update({ role }).eq("id", id), "set role");
      }
      return { id, client: await signIn(email(label)) };
    },

    /** Signs up the way a browser does, with whatever metadata it likes. */
    async signUp(label: string, metadata: Record<string, string>): Promise<TestUser> {
      const client = createPublicClient();
      const result = check(
        await client.auth.signUp({ email: email(label), password, options: { data: metadata } }),
        "sign up",
      );
      const id = result.data.user!.id;
      userIds.push(id);
      return { id, client };
    },

    async createClinic(): Promise<string> {
      if (!specialtyCreated) {
        check(
          await admin.from("specialties").insert({ id: specialtyId, name_en: "Test", name_ur: "ٹیسٹ" }),
          "create specialty",
        );
        specialtyCreated = true;
      }
      const id = randomUUID();
      check(
        await admin.from("clinics").insert({
          id,
          name_en: `Test clinic ${run}`,
          name_ur: "ٹیسٹ کلینک",
          city: "Lahore",
          area: "Test",
          latitude: 31.5,
          longitude: 74.3,
        }),
        "create clinic",
      );
      clinicIds.push(id);
      return id;
    },

    async createDoctor(
      clinicId: string,
      profileId: string | null,
      status: "approved" | "pending",
    ): Promise<string> {
      const id = randomUUID();
      check(
        await admin.from("doctors").insert({
          id,
          profile_id: profileId,
          clinic_id: clinicId,
          specialty_id: specialtyId,
          name_en: `Test doctor ${run}`,
          name_ur: "ٹیسٹ ڈاکٹر",
          qualifications: "MBBS",
          experience_years: 1,
          fee_pkr: 0,
          gender: "female",
          licence_no: "TEST-ONLY",
          status,
          is_demo: true,
        }),
        "create doctor",
      );
      doctorIds.push(id);
      return id;
    },

    /** A 30 minute slot that starts `minutes` after a fixed point ten days ahead. */
    async createSlot(doctorId: string, minutes: number): Promise<string> {
      const id = randomUUID();
      const start = Date.now() + 10 * 24 * 60 * 60_000 + minutes * 60_000;
      check(
        await admin.from("slots").insert({
          id,
          doctor_id: doctorId,
          starts_at: new Date(start).toISOString(),
          ends_at: new Date(start + 30 * 60_000).toISOString(),
        }),
        "create slot",
      );
      slotIds.push(id);
      return id;
    },

    /** A one minute slot at a given time, short so that it still fits late in the day. */
    async createSlotAt(doctorId: string, start: Date): Promise<string> {
      const id = randomUUID();
      check(
        await admin.from("slots").insert({
          id,
          doctor_id: doctorId,
          starts_at: start.toISOString(),
          ends_at: new Date(start.getTime() + 60_000).toISOString(),
        }),
        "create slot",
      );
      slotIds.push(id);
      return id;
    },

    async createSymptomCheck(patientId: string): Promise<string> {
      const id = randomUUID();
      check(
        await admin.from("symptom_checks").insert({
          id,
          patient_id: patientId,
          input_text: "test only",
          language: "en",
          kind: "unclear",
          consented_at: new Date().toISOString(),
        }),
        "create symptom check",
      );
      checkIds.push(id);
      return id;
    },

    async cleanup(): Promise<void> {
      // Appointments first: they hold slots, doctors and patients. Intake and notes go with them.
      const appointments = check(
        await admin.from("appointments").select("id").in("doctor_id", doctorIds),
        "find appointments",
      );
      const appointmentIds = (appointments.data ?? []).map((row) => row.id as string);
      const remove = async (table: string, column: string, ids: string[]) => {
        if (ids.length > 0) {
          check(await admin.from(table).delete().in(column, ids), `delete ${table}`);
        }
      };
      await remove("appointments", "id", appointmentIds);
      await remove("symptom_checks", "id", checkIds);
      await remove("slots", "id", slotIds);
      await remove("doctors", "id", doctorIds);
      await remove("clinics", "id", clinicIds);
      await remove("specialties", "id", specialtyCreated ? [specialtyId] : []);
      // The log rows written by the actions above. Every action of a test user is the test's, also
      // on a visit that a test already deleted.
      await remove("audit_log", "actor_id", userIds);
      await remove("audit_log", "entity_id", [...appointmentIds, ...doctorIds]);
      for (const id of userIds) {
        check(await admin.auth.admin.deleteUser(id), "delete user");
      }
    },
  };
}
