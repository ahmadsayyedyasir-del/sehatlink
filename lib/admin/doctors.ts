// What an admin sees and changes: doctors only, never a visit or anything a patient wrote.
import "server-only";
import { databaseError, type ErrorCode } from "@/lib/api/errors";
import { createClient } from "@/lib/supabase/server";
import type { ReviewStatus } from "@/lib/validation/admin";

type Row = {
  id: string;
  name_en: string;
  name_ur: string;
  qualifications: string;
  experience_years: number;
  fee_pkr: number;
  gender: "female" | "male";
  status: "pending" | "approved" | "rejected";
  is_demo: boolean;
  specialties: { name_en: string; name_ur: string };
  clinics: { name_en: string; name_ur: string; city: string; area: string };
};

type Private = {
  doctor_id: string;
  licence_no: string | null;
  approved_at: string | null;
  approved_by_name: string | null;
};

const toDoctor = (row: Row, hidden: Private | undefined) => ({
  id: row.id,
  nameEn: row.name_en,
  nameUr: row.name_ur,
  qualifications: row.qualifications,
  experienceYears: row.experience_years,
  feePkr: row.fee_pkr,
  gender: row.gender,
  status: row.status,
  isDemo: row.is_demo,
  specialty: { nameEn: row.specialties.name_en, nameUr: row.specialties.name_ur },
  clinic: {
    nameEn: row.clinics.name_en,
    nameUr: row.clinics.name_ur,
    city: row.clinics.city,
    area: row.clinics.area,
  },
  licenceNo: hidden?.licence_no ?? null,
  approvedAt: hidden?.approved_at ?? null,
  approvedByName: hidden?.approved_by_name ?? null,
});

export type ReviewDoctor = ReturnType<typeof toDoctor>;

/** Every doctor, by name. The private values come only through list_doctors_for_review. */
export async function listDoctorsForReview(): Promise<ReviewDoctor[]> {
  const supabase = await createClient();
  const [doctors, hidden] = await Promise.all([
    supabase
      .from("doctors")
      .select(
        `id, name_en, name_ur, qualifications, experience_years, fee_pkr, gender, status, is_demo,
         specialties(name_en, name_ur), clinics(name_en, name_ur, city, area)`,
      )
      .order("name_en"),
    supabase.rpc("list_doctors_for_review"),
  ]);
  if (doctors.error || hidden.error) throw new Error("Doctors could not be read");

  const byId = new Map((hidden.data as Private[]).map((row) => [row.doctor_id, row]));
  return (doctors.data as unknown as Row[]).map((row) => toDoctor(row, byId.get(row.id)));
}

/** The database records who approved, and logs each change of status. */
export async function reviewDoctor(id: string, status: ReviewStatus): Promise<ErrorCode | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("doctors").update({ status }).eq("id", id).select("id");
  if (error) return databaseError(error.message);
  return data.length === 0 ? "NOT_FOUND" : null;
}
