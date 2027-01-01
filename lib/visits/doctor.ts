import "server-only";
import { databaseError, type ErrorCode } from "@/lib/api/errors";
import { createClient } from "@/lib/supabase/server";

export type VisitRecord = {
  appointment: { id: string; status: "booked" | "completed" | "missed"; startsAt: string; endsAt: string };
  patient: { fullName: string };
  symptomCheck: {
    inputText: string;
    ageYears: number | null;
    urgency: "emergency" | "soon" | "routine" | null;
    results: { id: string }[];
    createdAt: string;
  } | null;
  intake: { answers: unknown; submittedAt: string | null } | null;
  visitNote: { note: string; followUpDate: string | null } | null;
};

/** The only way a doctor reads a record. The database logs each call, so call it once per view. */
export async function openRecord(appointmentId: string): Promise<VisitRecord | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("open_visit_record", { p_appointment_id: appointmentId });
  if (!error) return data as VisitRecord;
  if (databaseError(error.message) === "NOT_FOUND") return null;
  throw new Error("Visit record could not be read");
}

export async function saveNote(
  appointmentId: string,
  input: { note: string; followUpDate?: string },
): Promise<ErrorCode | null> {
  const supabase = await createClient();
  // The access rules show a doctor only their own visits.
  const visit = await supabase.from("appointments").select("doctor_id, status").eq("id", appointmentId).maybeSingle();
  if (visit.error) return "UNEXPECTED";
  if (!visit.data || visit.data.status === "cancelled") return "NOT_FOUND";

  const { error } = await supabase.from("visit_notes").upsert(
    {
      appointment_id: appointmentId,
      doctor_id: visit.data.doctor_id,
      note: input.note,
      follow_up_date: input.followUpDate ?? null,
    },
    { onConflict: "appointment_id" },
  );
  return error ? "UNEXPECTED" : null;
}

export async function completeVisit(appointmentId: string): Promise<ErrorCode | null> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("complete_appointment", { p_appointment_id: appointmentId });
  return error ? databaseError(error.message) : null;
}
