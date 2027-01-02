import { fail, handle, ok } from "@/lib/api/response";
import { getCurrentUser } from "@/lib/auth/current-user";
import { deleteCheck } from "@/lib/history/checks";
import { idSchema } from "@/lib/validation/booking";

export function DELETE(_: Request, context: RouteContext<"/api/v1/symptom-checks/[id]">) {
  return handle(async () => {
    const user = await getCurrentUser();
    if (!user) return fail("NOT_SIGNED_IN");
    if (user.role !== "patient") return fail("WRONG_ROLE");
    const id = idSchema.safeParse((await context.params).id);
    if (!id.success) return fail("NOT_FOUND");

    const error = await deleteCheck(id.data, user.id);
    return error ? fail(error) : ok({ id: id.data });
  });
}
