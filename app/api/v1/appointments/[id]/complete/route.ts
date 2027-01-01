import { fail, handle, ok } from "@/lib/api/response";
import { getCurrentUser } from "@/lib/auth/current-user";
import { idSchema } from "@/lib/validation/booking";
import { completeVisit } from "@/lib/visits/doctor";

export function POST(_: Request, context: RouteContext<"/api/v1/appointments/[id]/complete">) {
  return handle(async () => {
    const user = await getCurrentUser();
    if (!user) return fail("NOT_SIGNED_IN");
    if (user.role !== "doctor") return fail("WRONG_ROLE");
    const id = idSchema.safeParse((await context.params).id);
    if (!id.success) return fail("NOT_FOUND");

    const error = await completeVisit(id.data);
    return error ? fail(error) : ok({ id: id.data });
  });
}
