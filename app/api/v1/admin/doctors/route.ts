import { listDoctorsForReview } from "@/lib/admin/doctors";
import { fail, handle, ok } from "@/lib/api/response";
import { getCurrentUser } from "@/lib/auth/current-user";

export function GET() {
  return handle(async () => {
    const user = await getCurrentUser();
    if (!user) return fail("NOT_SIGNED_IN");
    if (user.role !== "admin") return fail("WRONG_ROLE");
    return ok(await listDoctorsForReview());
  });
}
