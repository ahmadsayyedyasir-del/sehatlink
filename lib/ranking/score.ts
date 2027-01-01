// Orders the doctors of one specialty by how soon they are free and how near they are.
// Pure: no database and no network. Ratings are not used.
import { sortByNextSlot } from "./next-slot";

export type Point = { latitude: number; longitude: number };

export const WEIGHTS = { availability: 0.6, distance: 0.4 };
/** From here on, a free time or a clinic counts for nothing. */
const AVAILABILITY_DAYS = 14;
const DISTANCE_KM = 20;

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** Great-circle distance. */
export function distanceKm(a: Point, b: Point): number {
  const latitude = radians(b.latitude - a.latitude);
  const longitude = radians(b.longitude - a.longitude);
  const half =
    Math.sin(latitude / 2) ** 2 +
    Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * Math.sin(longitude / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(half));
}

const share = (value: number, limit: number) => Math.max(0, Math.min(1, 1 - value / limit));

export type Reasons = { nextSlot: string | null; distanceKm: number | null };
type Rankable = { nameEn: string; nextSlot: string | null; location: Point };

/**
 * With a specialty chosen, the best score comes first. Otherwise the earliest free time does,
 * and there is no score. Equal scores keep the order of free time, then name.
 */
export function rankDoctors<T extends Rankable>(
  doctors: T[],
  { now, near, bySpecialty }: { now: Date; near: Point | null; bySpecialty: boolean },
): (T & { score: number | null; reasons: Reasons })[] {
  const ranked = sortByNextSlot(doctors).map((doctor) => {
    const km = near ? distanceKm(near, doctor.location) : null;
    const days = doctor.nextSlot ? (Date.parse(doctor.nextSlot) - now.getTime()) / 86_400_000 : null;
    const availability = days === null ? 0 : share(days, AVAILABILITY_DAYS);
    const score =
      km === null
        ? availability
        : WEIGHTS.availability * availability + WEIGHTS.distance * share(km, DISTANCE_KM);
    return {
      ...doctor,
      score: bySpecialty ? score : null,
      reasons: { nextSlot: doctor.nextSlot, distanceKm: km },
    };
  });
  return bySpecialty ? ranked.sort((a, b) => (b.score ?? 0) - (a.score ?? 0)) : ranked;
}
