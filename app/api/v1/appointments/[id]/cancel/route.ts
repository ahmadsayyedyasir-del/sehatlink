import { fail, handle, ok } from "@/lib/api/response";
import { getCurrentUser } from "@/lib/auth/current-user";
import { cancelVisit } from "@/lib/booking/appointments";
import { idSchema } from "@/lib/validation/booking";

export function POST(_: Request, context: RouteContext<"/api/v1/appointments/[id]/cancel">) {
  return handle(async () => {
    const user = await getCurrentUser();
    if (!user) return fail("NOT_SIGNED_IN");
    if (user.role !== "patient") return fail("WRONG_ROLE");
    const id = idSchema.safeParse((await context.params).id);
    if (!id.success) return fail("NOT_FOUND");

    const error = await cancelVisit(id.data);
    return error ? fail(error) : ok({ id: id.data, status: "cancelled" });
  });
}
