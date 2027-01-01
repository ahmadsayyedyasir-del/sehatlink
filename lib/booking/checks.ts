import "server-only";
import { createClient } from "@/lib/supabase/server";

/** Whether a visit may carry this symptom check: the patient's own, and never an alert. */
export async function canLinkCheck(checkId: string, patientId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("symptom_checks")
    .select("kind")
    .eq("id", checkId)
    .eq("patient_id", patientId)
    .maybeSingle();
  if (error) throw new Error("Symptom check could not be read");
  return data !== null && data.kind !== "emergency";
}
