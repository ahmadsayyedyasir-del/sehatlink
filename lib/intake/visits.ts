import "server-only";
import type { ErrorCode } from "@/lib/api/errors";
import { createClient } from "@/lib/supabase/server";
import { dangerCheck } from "@/lib/triage/danger";
import dangerModel from "@/lib/triage/danger.json";
import type { FollowUpAnswer } from "@/lib/triage/emergency";
import { answersSchema } from "@/lib/validation/intake";
import { questionsFor, type Answers } from "./questions";
import { checkIntake, type IntakeSafety } from "./safety";

/** The visits whose form was filled. The database returns the caller's own rows. */
export async function listAnsweredIds(): Promise<Set<string>> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("intake_responses").select("appointment_id");
  if (error) throw new Error("Intake could not be read");
  return new Set((data as { appointment_id: string }[]).map((row) => row.appointment_id));
}

/** The patient's own visit with its form, or null. */
export async function getIntake(appointmentId: string, patientId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("appointments")
    .select(
      `status, slots(starts_at), doctors(specialty_id),
       symptom_checks(input_text, age_years), intake_responses(answers, submitted_at)`,
    )
    .eq("id", appointmentId)
    .eq("patient_id", patientId)
    .maybeSingle();
  if (error) throw new Error("Intake could not be read");
  if (!data) return null;

  const row = data as unknown as {
    status: string;
    slots: { starts_at: string };
    doctors: { specialty_id: string };
    symptom_checks: { input_text: string; age_years: number | null } | null;
    intake_responses: { answers: Answers; submitted_at: string | null } | null;
  };
  const specialtyId = row.doctors.specialty_id;
  return {
    specialtyId,
    questions: questionsFor(specialtyId),
    // The database allows writing only until the visit starts.
    editable: row.status === "booked" && Date.parse(row.slots.starts_at) > Date.now(),
    answers: row.intake_responses?.answers ?? null,
    submittedAt: row.intake_responses?.submitted_at ?? null,
    complaint: row.symptom_checks?.input_text ?? "",
    ageYears: row.symptom_checks?.age_years ?? undefined,
  };
}

export type SaveResult = (IntakeSafety & { error?: never }) | { error: ErrorCode };

/** Checks every text answer, then saves. Nothing here is ever logged. */
export async function saveIntake(
  appointmentId: string,
  patientId: string,
  input: { answers: Record<string, string>; followUp?: FollowUpAnswer },
): Promise<SaveResult> {
  const intake = await getIntake(appointmentId, patientId);
  if (!intake) return { error: "NOT_FOUND" };
  if (!intake.editable) return { error: "NOT_EDITABLE" };
  const parsed = answersSchema(intake.specialtyId).safeParse(input.answers);
  if (!parsed.success) return { error: "INVALID_INPUT" };

  const texts = intake.questions.flatMap(({ id, type }) =>
    type === "text" && parsed.data[id] ? [parsed.data[id]] : [],
  );
  const safety = checkIntake(texts, (text) => dangerCheck(text, dangerModel).support, {
    answer: input.followUp,
    // A children's doctor sees children, so the rules for a child apply.
    ageYears: intake.ageYears ?? (intake.specialtyId === "pediatrics" ? 5 : undefined),
  });
  if (!safety.save) return safety;

  const supabase = await createClient();
  const { error } = await supabase
    .from("intake_responses")
    .upsert(
      { appointment_id: appointmentId, answers: parsed.data, submitted_at: new Date().toISOString() },
      { onConflict: "appointment_id" },
    );
  if (error) return { error: "UNEXPECTED" };
  return safety;
}
