import "server-only";
import { databaseError, type ErrorCode } from "@/lib/api/errors";
import type { CurrentUser } from "@/lib/auth/current-user";
import { createClient } from "@/lib/supabase/server";
import type { VisitStatus } from "./group";

type Row = {
  id: string;
  status: VisitStatus;
  slots: { starts_at: string; ends_at: string };
  profiles: { full_name: string };
  doctors: {
    id: string;
    name_en: string;
    name_ur: string;
    fee_pkr: number;
    is_demo: boolean;
    status: "pending" | "approved" | "rejected";
    specialties: { name_en: string; name_ur: string };
    clinics: { name_en: string; name_ur: string; city: string; area: string };
  };
};

const toVisit = (row: Row) => ({
  id: row.id,
  status: row.status,
  startsAt: row.slots.starts_at,
  endsAt: row.slots.ends_at,
  patientName: row.profiles.full_name,
  doctor: {
    id: row.doctors.id,
    nameEn: row.doctors.name_en,
    nameUr: row.doctors.name_ur,
    feePkr: row.doctors.fee_pkr,
    isDemo: row.doctors.is_demo,
    // Only an approved doctor has a public page.
    hasPage: row.doctors.status === "approved",
    specialty: { nameEn: row.doctors.specialties.name_en, nameUr: row.doctors.specialties.name_ur },
    clinic: {
      nameEn: row.doctors.clinics.name_en,
      nameUr: row.doctors.clinics.name_ur,
      city: row.doctors.clinics.city,
      area: row.doctors.clinics.area,
    },
  },
});

export type Visit = ReturnType<typeof toVisit>;

/** The user's own visits, as patient or as doctor. The access rules keep others out. */
export async function listVisits(user: CurrentUser): Promise<Visit[]> {
  const supabase = await createClient();
  let query = supabase.from("appointments").select(
    `id, status, slots(starts_at, ends_at), profiles(full_name),
     doctors(id, name_en, name_ur, fee_pkr, is_demo, status,
       specialties(name_en, name_ur), clinics(name_en, name_ur, city, area))`,
  );
  // Also filtered here, so the rules are not the only thing that narrows the list.
  if (user.role === "patient") query = query.eq("patient_id", user.id);
  const { data, error } = await query;
  if (error) throw new Error("Appointments could not be read");

  const rows = data as unknown as Row[];
  // A cancelled visit hides the patient's profile from the doctor.
  return rows.map((row) => toVisit({ ...row, profiles: row.profiles ?? { full_name: "" } }));
}

export async function bookSlot(
  slotId: string,
  symptomCheckId: string | undefined,
): Promise<{ id: string; error?: never } | { id?: never; error: ErrorCode }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("book_slot", {
    p_slot_id: slotId,
    p_symptom_check_id: symptomCheckId ?? null,
  });
  return error ? { error: databaseError(error.message) } : { id: data as string };
}

export async function cancelVisit(id: string): Promise<ErrorCode | null> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_appointment", { p_appointment_id: id });
  return error ? databaseError(error.message) : null;
}

export async function rescheduleVisit(id: string, slotId: string): Promise<ErrorCode | null> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("reschedule_appointment", { p_appointment_id: id, p_slot_id: slotId });
  return error ? databaseError(error.message) : null;
}
