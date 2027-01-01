import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonClass } from "@/components/Button";
import { Card } from "@/components/Card";
import { IntakeForm } from "@/components/IntakeForm";
import { SummaryList } from "@/components/SummaryList";
import { requireRole } from "@/lib/auth/current-user";
import { getI18n } from "@/lib/i18n/server";
import { ANSWER_MAX } from "@/lib/intake/questions";
import { summarise } from "@/lib/intake/summary";
import { getIntake } from "@/lib/intake/visits";
import { idSchema } from "@/lib/validation/booking";

export default async function IntakePage({ params }: PageProps<"/patient/intake/[id]">) {
  const id = idSchema.safeParse((await params).id);
  if (!id.success) notFound();
  const user = await requireRole("patient", `/patient/intake/${id.data}`);
  const [{ t }, intake] = await Promise.all([getI18n(), getIntake(id.data, user.id)]);
  if (!intake) notFound();
  const lines = summarise(intake.answers);

  return (
    <>
      <h1 className="text-2xl font-semibold">{t.intake.title}</h1>
      <p className="mt-2 mb-4 text-muted">{intake.editable ? t.intake.intro : t.intake.closed}</p>
      {intake.editable ? (
        <IntakeForm
          visitId={id.data}
          questions={intake.questions}
          initial={intake.answers ?? { complaint: intake.complaint.slice(0, ANSWER_MAX) }}
        />
      ) : (
        <>
          <Card>{lines.length > 0 ? <SummaryList lines={lines} t={t} /> : <p>{t.intake.noAnswers}</p>}</Card>
          <Link href="/patient/appointments" className={`mt-4 ${buttonClass("secondary")}`}>
            {t.intake.back}
          </Link>
        </>
      )}
    </>
  );
}
