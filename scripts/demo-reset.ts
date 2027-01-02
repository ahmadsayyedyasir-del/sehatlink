// Removes the visits, symptom checks, intake answers, notes and ratings of the five demo accounts.
// Without --confirm it only prints the counts. No other account's rows are touched.
import { check, createAdminClient } from "./lib/supabase";
import { demoUsers } from "./seed-data";

const confirm = process.argv.includes("--confirm");
const admin = createAdminClient();

async function main() {
  const listed = check(await admin.auth.admin.listUsers({ page: 1, perPage: 1000 }), "list users");
  const emails: string[] = demoUsers.map((user) => user.email);
  const ids = listed.data.users.filter((user) => emails.includes(user.email ?? "")).map((user) => user.id);
  console.log(`Demo accounts found: ${ids.length} of ${emails.length}.`);

  // Visits are the demo patients' own. A visit another patient booked with a demo doctor stays.
  const visits = check(await admin.from("appointments").select("id").in("patient_id", ids), "find visits");
  const visitIds = (visits.data ?? []).map((row) => row.id as string);

  async function count(table: string, column: string, values: string[]) {
    const result = check(
      await admin.from(table).select("*", { count: "exact", head: true }).in(column, values),
      `count ${table}`,
    );
    return result.count ?? 0;
  }

  console.table({
    visits: visitIds.length,
    "symptom checks": await count("symptom_checks", "patient_id", ids),
    "intake answers": await count("intake_responses", "appointment_id", visitIds),
    "visit notes": await count("visit_notes", "appointment_id", visitIds),
    ratings: await count("ratings", "appointment_id", visitIds),
  });

  if (!confirm) {
    console.log("Nothing was removed. To remove these rows: npm run demo:reset -- --confirm");
  } else {
    // Intake answers, notes and ratings go with their visit. The database corrects the averages.
    check(await admin.from("appointments").delete().in("patient_id", ids), "delete visits");
    check(await admin.from("symptom_checks").delete().in("patient_id", ids), "delete symptom checks");
    console.log("Removed.");
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
