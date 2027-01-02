import { fail, handle, ok, readJson } from "@/lib/api/response";
import { getCurrentUser } from "@/lib/auth/current-user";
import { idSchema } from "@/lib/validation/booking";
import { ratingSchema } from "@/lib/validation/rating";
import { rateVisit } from "@/lib/visits/ratings";

export function PUT(request: Request, context: RouteContext<"/api/v1/appointments/[id]/rating">) {
  return handle(async () => {
    const user = await getCurrentUser();
    if (!user) return fail("NOT_SIGNED_IN");
    if (user.role !== "patient") return fail("WRONG_ROLE");
    const body = ratingSchema.safeParse(await readJson(request));
    if (!body.success) return fail("INVALID_INPUT");
    const id = idSchema.safeParse((await context.params).id);
    if (!id.success) return fail("NOT_FOUND");

    const error = await rateVisit(id.data, body.data.stars);
    return error ? fail(error) : ok({ id: id.data, stars: body.data.stars });
  });
}
