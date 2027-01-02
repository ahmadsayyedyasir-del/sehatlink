import "server-only";
import { databaseError, type ErrorCode } from "@/lib/api/errors";
import { createClient } from "@/lib/supabase/server";

/** The patient's own stars by appointment. The database returns no one else's. */
export async function listRatings(): Promise<Map<string, number>> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("ratings").select("appointment_id, stars");
  if (error) throw new Error("Ratings could not be read");
  return new Map((data as { appointment_id: string; stars: number }[]).map((row) => [row.appointment_id, row.stars]));
}

/** The database checks that the visit is the caller's and completed. */
export async function rateVisit(id: string, stars: number): Promise<ErrorCode | null> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("rate_visit", { p_appointment_id: id, p_stars: stars });
  return error ? databaseError(error.message) : null;
}
