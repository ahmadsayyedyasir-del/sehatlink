// Demo specialties, clinics, doctors, slots and users. Safe to run again:
// rows that exist are left alone, so bookings and approvals stay.
import { check, createAdminClient, requireEnv } from "./lib/supabase";
import { clinics, demoUsers, doctors, slotTimes, specialties } from "./seed-data";

const admin = createAdminClient();

async function addMissing(table: string, rows: object[], onConflict: string) {
  for (let from = 0; from < rows.length; from += 500) {
    check(
      await admin.from(table).upsert(rows.slice(from, from + 500), { onConflict, ignoreDuplicates: true }),
      `seed ${table}`,
    );
  }
}

async function ensureUsers(): Promise<Map<string, string>> {
  const listed = check(await admin.auth.admin.listUsers({ perPage: 1000 }), "list users");
  const ids = new Map<string, string>();
  for (const user of demoUsers) {
    let id = listed.data.users.find((found) => found.email === user.email)?.id;
    if (!id) {
      const created = check(
        await admin.auth.admin.createUser({
          email: user.email,
          password: requireEnv("DEMO_USER_PASSWORD"),
          email_confirm: true,
          user_metadata: { full_name: user.fullName },
        }),
        "create user",
      );
      id = created.data.user!.id;
    }
    check(await admin.from("profiles").update({ role: user.role }).eq("id", id), "set role");
    ids.set(user.email, id);
  }
  return ids;
}

async function count(table: string): Promise<number> {
  const result = check(await admin.from(table).select("*", { count: "exact", head: true }), table);
  return result.count ?? 0;
}

async function main() {
  const users = await ensureUsers();
  await addMissing("specialties", specialties, "id");
  await addMissing("clinics", clinics, "id");

  const approval = { approved_by: users.get(demoUsers[0].email), approved_at: new Date().toISOString() };
  await addMissing(
    "doctors",
    doctors.map((doctor) => ({
      ...doctor,
      ...(doctor.status === "approved" ? approval : { approved_by: null, approved_at: null }),
    })),
    "id",
  );

  // Doctors seeded before licence numbers existed. Only the empty column is written.
  for (const doctor of doctors) {
    check(
      await admin.from("doctors").update({ licence_no: doctor.licence_no }).eq("id", doctor.id).is("licence_no", null),
      "set licence",
    );
  }

  for (const user of demoUsers) {
    if (user.doctorId) {
      check(
        await admin
          .from("doctors")
          .update({ profile_id: users.get(user.email) })
          .eq("id", user.doctorId)
          .is("profile_id", null),
        "link doctor",
      );
    }
  }

  const times = slotTimes(new Date());
  await addMissing(
    "slots",
    doctors.flatMap((doctor) => times.map((time) => ({ doctor_id: doctor.id, ...time }))),
    "doctor_id,starts_at",
  );

  for (const table of ["specialties", "clinics", "doctors", "slots", "profiles"]) {
    console.log(`${table}: ${await count(table)}`);
  }
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
});
