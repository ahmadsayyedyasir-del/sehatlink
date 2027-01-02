import { z } from "zod";
import { areas, genders, specialtyIds } from "@/lib/doctors/values";

// A form sends an empty string for "any".
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

const maxFee = optional(
  z.string().regex(/^\d{1,6}$/).transform(Number),
);

export const doctorFilterSchema = z.object({
  specialty: optional(z.enum(specialtyIds)),
  area: optional(z.enum(areas)),
  gender: optional(z.enum(genders)),
  maxFee,
});

export type DoctorFilters = z.infer<typeof doctorFilterSchema>;

/** For the page: a bad value in the address is dropped instead of breaking the list. */
export function lenientFilters(input: Record<string, unknown>): DoctorFilters {
  const filters: Record<string, unknown> = {};
  for (const [name, schema] of Object.entries(doctorFilterSchema.shape)) {
    const result = schema.safeParse(input[name]);
    if (result.success) filters[name] = result.data;
  }
  return filters as DoctorFilters;
}

export const idSchema = z.uuid();

/** The symptom check carried through the booking pages. Anything else is dropped. */
export function checkParam(value: unknown): string | undefined {
  const result = idSchema.safeParse(value);
  return result.success ? result.data : undefined;
}

export const withCheck = (path: string, check: string | undefined) =>
  check ? `${path}${path.includes("?") ? "&" : "?"}check=${check}` : path;

export const bookingSchema = z.object({
  slotId: z.uuid(),
  symptomCheckId: z.uuid().optional(),
});

export const rescheduleSchema = z.object({ slotId: z.uuid() });

export const slotRangeSchema = z.object({
  from: optional(z.iso.datetime({ offset: true })),
  to: optional(z.iso.datetime({ offset: true })),
});
