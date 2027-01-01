import { fail, handle, ok, readJson } from "@/lib/api/response";
import { getCurrentUser } from "@/lib/auth/current-user";
import { bookSlot, listVisits } from "@/lib/booking/appointments";
import { bookingSchema } from "@/lib/validation/booking";

export function GET() {
  return handle(async () => {
    const user = await getCurrentUser();
    if (!user) return fail("NOT_SIGNED_IN");
    if (user.role === "admin") return fail("WRONG_ROLE");
    return ok(await listVisits(user));
  });
}

export function POST(request: Request) {
  return handle(async () => {
    const user = await getCurrentUser();
    if (!user) return fail("NOT_SIGNED_IN");
    if (user.role !== "patient") return fail("WRONG_ROLE");
    const input = bookingSchema.safeParse(await readJson(request));
    if (!input.success) return fail("INVALID_INPUT");

    const result = await bookSlot(input.data.slotId, input.data.symptomCheckId);
    return result.error ? fail(result.error) : ok({ id: result.id }, 201);
  });
}
