import { fail, handle, ok, readJson } from "@/lib/api/response";
import { getCurrentUser } from "@/lib/auth/current-user";
import { rescheduleVisit } from "@/lib/booking/appointments";
import { idSchema, rescheduleSchema } from "@/lib/validation/booking";

export function POST(request: Request, context: RouteContext<"/api/v1/appointments/[id]/reschedule">) {
  return handle(async () => {
    const user = await getCurrentUser();
    if (!user) return fail("NOT_SIGNED_IN");
    if (user.role !== "patient") return fail("WRONG_ROLE");
    const id = idSchema.safeParse((await context.params).id);
    if (!id.success) return fail("NOT_FOUND");
    const input = rescheduleSchema.safeParse(await readJson(request));
    if (!input.success) return fail("INVALID_INPUT");

    const error = await rescheduleVisit(id.data, input.data.slotId);
    return error ? fail(error) : ok({ id: id.data });
  });
}
