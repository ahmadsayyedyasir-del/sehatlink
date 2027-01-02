import "server-only";
import { centreOf } from "@/lib/ranking/location";
import { rankDoctors, type Point, type Reasons } from "@/lib/ranking/score";
import { createClient } from "@/lib/supabase/server";
import type { DoctorFilters } from "@/lib/validation/booking";
import { areas, type Area } from "./values";

// Only public columns. The database refuses the rest.
const COLUMNS =
  "id, name_en, name_ur, qualifications, experience_years, fee_pkr, gender, is_demo, specialty_id, rating_avg, rating_count";

type Row = {
  id: string;
  name_en: string;
  name_ur: string;
  qualifications: string;
  experience_years: number;
  fee_pkr: number;
  gender: "female" | "male";
  is_demo: boolean;
  specialty_id: string;
  rating_avg: number | null;
  rating_count: number;
  specialties: { name_en: string; name_ur: string };
  clinics: { name_en: string; name_ur: string; city: string; area: string; latitude: number; longitude: number };
};

const toDoctor = (row: Row) => ({
  id: row.id,
  nameEn: row.name_en,
  nameUr: row.name_ur,
  qualifications: row.qualifications,
  experienceYears: row.experience_years,
  feePkr: row.fee_pkr,
  gender: row.gender,
  isDemo: row.is_demo,
  ratingAvg: row.rating_avg,
  ratingCount: row.rating_count,
  specialty: { id: row.specialty_id, nameEn: row.specialties.name_en, nameUr: row.specialties.name_ur },
  clinic: {
    nameEn: row.clinics.name_en,
    nameUr: row.clinics.name_ur,
    city: row.clinics.city,
    area: row.clinics.area,
  },
  location: { latitude: row.clinics.latitude, longitude: row.clinics.longitude },
});

export type Doctor = ReturnType<typeof toDoctor>;
export type ListedDoctor = Doctor & { nextSlot: string | null; score: number | null; reasons: Reasons };
export type Slot = { id: string; startsAt: string; endsAt: string };

const SELECT = `${COLUMNS}, specialties(name_en, name_ur), clinics!inner(name_en, name_ur, city, area, latitude, longitude)`;

export async function listDoctors(filters: DoctorFilters, near: Point | null): Promise<ListedDoctor[]> {
  const supabase = await createClient();
  // The status filter is needed: an admin may read pending doctors too.
  let query = supabase.from("doctors").select(SELECT).eq("status", "approved");
  if (filters.specialty) query = query.eq("specialty_id", filters.specialty);
  if (filters.gender) query = query.eq("gender", filters.gender);
  if (filters.maxFee !== undefined) query = query.lte("fee_pkr", filters.maxFee);
  if (filters.area) query = query.eq("clinics.area", filters.area);

  const [doctors, next] = await Promise.all([query, supabase.rpc("get_next_open_slots")]);
  if (doctors.error || next.error) throw new Error("Doctors could not be read");

  const slots = new Map(
    (next.data as { doctor_id: string; starts_at: string | null }[]).map((s) => [s.doctor_id, s.starts_at]),
  );
  return rankDoctors(
    (doctors.data as unknown as Row[]).map((row) => ({ ...toDoctor(row), nextSlot: slots.get(row.id) ?? null })),
    { now: new Date(), near, bySpecialty: filters.specialty !== undefined },
  );
}

/** The middle of each area's clinics, for a patient who picks an area. */
export async function listAreaCentres(): Promise<{ area: Area; centre: Point }[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("clinics").select("area, latitude, longitude");
  if (error) throw new Error("Clinics could not be read");
  const clinics = data as (Point & { area: string })[];
  return areas.flatMap((area) => {
    const centre = centreOf(clinics.filter((clinic) => clinic.area === area));
    return centre ? [{ area, centre }] : [];
  });
}

type Specialty = { id: string; nameEn: string; nameUr: string };

// The list is public, the same for everyone and changes only with the seed script.
const SPECIALTY_MINUTES = 10;
let specialtyCache: { until: number; list: Specialty[] } | undefined;

export async function listSpecialties(): Promise<Specialty[]> {
  if (specialtyCache && Date.now() < specialtyCache.until) return specialtyCache.list;
  const supabase = await createClient();
  const { data, error } = await supabase.from("specialties").select("id, name_en, name_ur").order("name_en");
  if (error) throw new Error("Specialties could not be read");
  const list = (data as { id: string; name_en: string; name_ur: string }[]).map((row) => ({
    id: row.id,
    nameEn: row.name_en,
    nameUr: row.name_ur,
  }));
  specialtyCache = { until: Date.now() + SPECIALTY_MINUTES * 60_000, list };
  return list;
}

/** An approved doctor, or null. */
export async function getDoctor(id: string): Promise<Doctor | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("doctors")
    .select(SELECT)
    .eq("status", "approved")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Doctor could not be read");
  return data ? toDoctor(data as unknown as Row) : null;
}

/** Free slots. The database returns none for a doctor who is not approved, and at most 31 days. */
export async function getOpenSlots(doctorId: string, from: Date, to: Date): Promise<Slot[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_open_slots", {
    p_doctor_id: doctorId,
    p_from: from.toISOString(),
    p_to: to.toISOString(),
  });
  if (error) throw new Error("Slots could not be read");
  return (data as { slot_id: string; starts_at: string; ends_at: string }[]).map((s) => ({
    id: s.slot_id,
    startsAt: s.starts_at,
    endsAt: s.ends_at,
  }));
}
