import { fail, handle, ok, readJson } from "@/lib/api/response";
import { getCurrentUser } from "@/lib/auth/current-user";
import { idSchema } from "@/lib/validation/booking";
import { noteSchema } from "@/lib/validation/intake";
import { saveNote } from "@/lib/visits/doctor";

export function PUT(request: Request, context: RouteContext<"/api/v1/appointments/[id]/notes">) {
  return handle(async () => {
    const user = await getCurrentUser();
    if (!user) return fail("NOT_SIGNED_IN");
    if (user.role !== "doctor") return fail("WRONG_ROLE");
    const input = noteSchema.safeParse(await readJson(request));
    if (!input.success) return fail("INVALID_INPUT");
    const id = idSchema.safeParse((await context.params).id);
    if (!id.success) return fail("NOT_FOUND");

    const error = await saveNote(id.data, input.data);
    return error ? fail(error) : ok({ id: id.data });
  });
}
