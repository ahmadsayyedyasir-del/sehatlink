// A patient's saved symptom checks, read and removed with their own client.
import "server-only";
import type { ErrorCode } from "@/lib/api/errors";
import { createClient } from "@/lib/supabase/server";
import type { StoredCheck } from "./entries";

export async function listChecks(patientId: string): Promise<StoredCheck[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("symptom_checks")
    .select("id, created_at, input_text, kind, results")
    .eq("patient_id", patientId);
  if (error) throw new Error("Symptom checks could not be read");
  return (
    data as { id: string; created_at: string; input_text: string; kind: StoredCheck["kind"]; results: unknown }[]
  ).map((row) => ({
    id: row.id,
    createdAt: row.created_at,
    text: row.input_text,
    kind: row.kind,
    results: row.results,
  }));
}

/** The checks a visit still uses. The database refuses to delete these. */
export async function listUsedCheckIds(patientId: string): Promise<Set<string>> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("appointments")
    .select("symptom_check_id")
    .eq("patient_id", patientId)
    .neq("status", "cancelled")
    .not("symptom_check_id", "is", null);
  if (error) throw new Error("Appointments could not be read");
  return new Set((data as { symptom_check_id: string }[]).map((row) => row.symptom_check_id));
}

export async function deleteCheck(id: string, patientId: string): Promise<ErrorCode | null> {
  const supabase = await createClient();
  const own = await supabase.from("symptom_checks").select("id").eq("id", id).eq("patient_id", patientId).maybeSingle();
  if (own.error) return "UNEXPECTED";
  if (!own.data) return "NOT_FOUND";
  // The delete rule leaves a check that a visit uses, and reports no error: no row comes back.
  const removed = await supabase.from("symptom_checks").delete().eq("id", id).select("id");
  if (removed.error) return "UNEXPECTED";
  return removed.data.length === 0 ? "CHECK_IN_USE" : null;
}
