import { createLimiter } from "@/lib/api/rate-limit";
import { fail, handle, ok, readJson } from "@/lib/api/response";
import { getCurrentUser } from "@/lib/auth/current-user";
import { runCheck } from "@/lib/triage/check";
import { saveCheck } from "@/lib/triage/save";
import { symptomCheckSchema } from "@/lib/validation/symptoms";

const allow = createLimiter(20, 10 * 60_000);

export function POST(request: Request) {
  return handle(async () => {
    // Without a proxy in front, a caller can set this header. See docs/DECISIONS.md.
    const address = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
    if (!allow(address)) return fail("TOO_MANY_REQUESTS");

    const input = symptomCheckSchema.safeParse(await readJson(request));
    if (!input.success) return fail("INVALID_INPUT");

    // Only a consenting patient is looked up. The advice is given even if sign-in is down.
    const user = input.data.consent ? await getCurrentUser().catch(() => null) : null;

    return ok(
      await runCheck(input.data, {
        // Imported here, so an alert never waits for the model or fails with it.
        classifier: async () => (await import("@/lib/triage/model")).classifier,
        save: user?.role === "patient" ? (check) => saveCheck(user.id, check) : undefined,
      }),
    );
  });
}
