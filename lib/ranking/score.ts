// Orders the doctors of one specialty by how soon they are free, how near they are and their rating.
// Pure: no database and no network.
import { sortByNextSlot } from "./next-slot";

export type Point = { latitude: number; longitude: number };

export const WEIGHTS = { availability: 0.5, distance: 0.3, rating: 0.2 };
/** From here on, a free time or a clinic counts for nothing. */
const AVAILABILITY_DAYS = 14;
const DISTANCE_KM = 20;
// A doctor with few ratings is pulled towards the middle: as if 5 more patients had given 3.5.
const PRIOR_STARS = 3.5;
const PRIOR_COUNT = 5;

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

/** From 0 (all one star) to 1 (all five). */
function ratingShare(average: number | null, count: number): number {
  const smoothed = ((average ?? 0) * count + PRIOR_STARS * PRIOR_COUNT) / (count + PRIOR_COUNT);
  return (smoothed - 1) / 4;
}

export type Reasons = {
  nextSlot: string | null;
  distanceKm: number | null;
  /** Null until the doctor has a rating. */
  rating: { average: number; count: number } | null;
};
type Rankable = {
  nameEn: string;
  nextSlot: string | null;
  location: Point;
  ratingAvg: number | null;
  ratingCount: number;
};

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
    const known =
      WEIGHTS.availability * availability + WEIGHTS.rating * ratingShare(doctor.ratingAvg, doctor.ratingCount);
    // Without a location the other two weights are stretched to add up to the whole.
    const score =
      km === null
        ? known / (WEIGHTS.availability + WEIGHTS.rating)
        : known + WEIGHTS.distance * share(km, DISTANCE_KM);
    return {
      ...doctor,
      score: bySpecialty ? score : null,
      reasons: {
        nextSlot: doctor.nextSlot,
        distanceKm: km,
        rating:
          doctor.ratingCount > 0 && doctor.ratingAvg !== null
            ? { average: doctor.ratingAvg, count: doctor.ratingCount }
            : null,
      },
    };
  });
  return bySpecialty ? ranked.sort((a, b) => (b.score ?? 0) - (a.score ?? 0)) : ranked;
}
