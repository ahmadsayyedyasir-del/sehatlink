import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { SavedCheck } from "./check";

/** Called only after the signed-in patient was checked and had ticked consent. */
export async function saveCheck(patientId: string, check: SavedCheck): Promise<string> {
  const { data, error } = await createAdminClient()
    .from("symptom_checks")
    .insert({
      patient_id: patientId,
      input_text: check.text,
      language: check.language,
      age_years: check.ageYears ?? null,
      kind: check.kind,
      matched_rules: check.matchedRules,
      consented_at: new Date().toISOString(),
      urgency: check.urgency,
      results: check.results,
      model_version: check.modelVersion,
    })
    .select("id")
    .single();
  if (error) throw new Error("Symptom check could not be saved");
  return data.id as string;
}
