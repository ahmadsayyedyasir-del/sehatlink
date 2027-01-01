import { fail, handle, ok, readJson } from "@/lib/api/response";
import { getCurrentUser } from "@/lib/auth/current-user";
import { summarise } from "@/lib/intake/summary";
import { getIntake, saveIntake } from "@/lib/intake/visits";
import { idSchema } from "@/lib/validation/booking";
import { intakeRequestSchema } from "@/lib/validation/intake";
import { openRecord } from "@/lib/visits/doctor";

type Context = RouteContext<"/api/v1/appointments/[id]/intake">;

export function GET(_: Request, context: Context) {
  return handle(async () => {
    const user = await getCurrentUser();
    if (!user) return fail("NOT_SIGNED_IN");
    if (user.role === "admin") return fail("WRONG_ROLE");
    const id = idSchema.safeParse((await context.params).id);
    if (!id.success) return fail("NOT_FOUND");

    if (user.role === "doctor") {
      const record = await openRecord(id.data);
      if (!record) return fail("NOT_FOUND");
      const answers = record.intake?.answers ?? null;
      return ok({ answers, submittedAt: record.intake?.submittedAt ?? null, summary: summarise(answers) });
    }
    const intake = await getIntake(id.data, user.id);
    if (!intake) return fail("NOT_FOUND");
    const { answers, submittedAt, questions, editable } = intake;
    return ok({ answers, submittedAt, questions, editable, summary: summarise(answers) });
  });
}

export function PUT(request: Request, context: Context) {
  return handle(async () => {
    const user = await getCurrentUser();
    if (!user) return fail("NOT_SIGNED_IN");
    if (user.role !== "patient") return fail("WRONG_ROLE");
    const input = intakeRequestSchema.safeParse(await readJson(request));
    if (!input.success) return fail("INVALID_INPUT");
    const id = idSchema.safeParse((await context.params).id);
    if (!id.success) return fail("NOT_FOUND");

    const result = await saveIntake(id.data, user.id, input.data);
    return result.error ? fail(result.error) : ok(result);
  });
}
