import { fail, handle, ok } from "@/lib/api/response";
import { getDoctor } from "@/lib/doctors/queries";
import { idSchema } from "@/lib/validation/booking";

export function GET(_: Request, context: RouteContext<"/api/v1/doctors/[id]">) {
  return handle(async () => {
    const id = idSchema.safeParse((await context.params).id);
    const doctor = id.success ? await getDoctor(id.data) : null;
    return doctor ? ok(doctor) : fail("NOT_FOUND");
  });
}
