import { reviewDoctor } from "@/lib/admin/doctors";
import { fail, handle, ok, readJson } from "@/lib/api/response";
import { getCurrentUser } from "@/lib/auth/current-user";
import { reviewSchema } from "@/lib/validation/admin";
import { idSchema } from "@/lib/validation/booking";

export function PATCH(request: Request, context: RouteContext<"/api/v1/admin/doctors/[id]">) {
  return handle(async () => {
    const user = await getCurrentUser();
    if (!user) return fail("NOT_SIGNED_IN");
    if (user.role !== "admin") return fail("WRONG_ROLE");
    const body = reviewSchema.safeParse(await readJson(request));
    if (!body.success) return fail("INVALID_INPUT");
    const id = idSchema.safeParse((await context.params).id);
    if (!id.success) return fail("NOT_FOUND");

    const error = await reviewDoctor(id.data, body.data.status);
    return error ? fail(error) : ok({ id: id.data, status: body.data.status });
  });
}
