import "server-only";
import { createClient } from "@/lib/supabase/server";

export type PatientNote = { note: string; followUpDate: string | null };

/** The patient's notes by appointment. The database returns completed visits only. */
export async function listNotes(): Promise<Map<string, PatientNote>> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("visit_notes").select("appointment_id, note, follow_up_date");
  if (error) throw new Error("Notes could not be read");
  return new Map(
    (data as { appointment_id: string; note: string; follow_up_date: string | null }[]).map((row) => [
      row.appointment_id,
      { note: row.note, followUpDate: row.follow_up_date },
    ]),
  );
}
