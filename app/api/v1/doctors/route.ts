import { cookies } from "next/headers";
import { fail, handle, ok } from "@/lib/api/response";
import { listDoctors } from "@/lib/doctors/queries";
import { NEAR_COOKIE, parseNear } from "@/lib/ranking/location";
import { doctorFilterSchema } from "@/lib/validation/booking";

export function GET(request: Request) {
  return handle(async () => {
    const input = doctorFilterSchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
    if (!input.success) return fail("INVALID_INPUT");
    // The location comes from a cookie, never from the address.
    const near = parseNear((await cookies()).get(NEAR_COOKIE)?.value);
    return ok(await listDoctors(input.data, near));
  });
}
