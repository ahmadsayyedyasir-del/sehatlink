import { fail, handle, ok } from "@/lib/api/response";
import { getDoctor, getOpenSlots } from "@/lib/doctors/queries";
import { idSchema, slotRangeSchema } from "@/lib/validation/booking";

const DEFAULT_RANGE_MS = 14 * 24 * 60 * 60_000;

export function GET(request: Request, context: RouteContext<"/api/v1/doctors/[id]/slots">) {
  return handle(async () => {
    const range = slotRangeSchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
    if (!range.success) return fail("INVALID_INPUT");
    const id = idSchema.safeParse((await context.params).id);
    if (!id.success) return fail("NOT_FOUND");

    const from = range.data.from ? new Date(range.data.from) : new Date();
    const to = range.data.to ? new Date(range.data.to) : new Date(from.getTime() + DEFAULT_RANGE_MS);
    const [doctor, slots] = await Promise.all([getDoctor(id.data), getOpenSlots(id.data, from, to)]);
    return doctor ? ok(slots) : fail("NOT_FOUND");
  });
}
