import { fail, handle, ok } from "@/lib/api/response";
import { listDoctors } from "@/lib/doctors/queries";
import { doctorFilterSchema } from "@/lib/validation/booking";

export function GET(request: Request) {
  return handle(async () => {
    const input = doctorFilterSchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
    return input.success ? ok(await listDoctors(input.data)) : fail("INVALID_INPUT");
  });
}
