// The patient's rough position, kept in a short-lived cookie. Never in an address or the database.
import { z } from "zod";
import type { Point } from "./score";

export const NEAR_COOKIE = "near";
export const NEAR_SECONDS = 30 * 60;

/** Two decimals is about 1 km. Rounded before it is stored. */
export const formatNear = ({ latitude, longitude }: Point) => `${latitude.toFixed(2)}_${longitude.toFixed(2)}`;

const schema = z
  .string()
  .regex(/^-?\d{1,2}\.\d{2}_-?\d{1,3}\.\d{2}$/)
  .transform((value) => {
    const [latitude, longitude] = value.split("_").map(Number);
    return { latitude, longitude };
  })
  .pipe(z.object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180) }));

/** A bad or missing value means no location. */
export function parseNear(value: string | undefined): Point | null {
  const result = schema.safeParse(value);
  return result.success ? result.data : null;
}

/** The middle of some places, or null when there are none. */
export function centreOf(points: Point[]): Point | null {
  if (points.length === 0) return null;
  const mean = (key: keyof Point) => points.reduce((sum, point) => sum + point[key], 0) / points.length;
  return { latitude: mean("latitude"), longitude: mean("longitude") };
}
