import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonClass } from "@/components/Button";
import { Card } from "@/components/Card";
import { SummaryList } from "@/components/SummaryList";
import { VisitNoteForm } from "@/components/VisitNoteForm";
import { requireRole } from "@/lib/auth/current-user";
import { listSpecialties } from "@/lib/doctors/queries";
import { nameOf } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { summarise } from "@/lib/intake/summary";
import { formatDate, formatTime } from "@/lib/time";
import { idSchema } from "@/lib/validation/booking";
import { openRecord } from "@/lib/visits/doctor";

export default async function RecordPage({ params }: PageProps<"/doctor/appointments/[id]">) {
  const id = idSchema.safeParse((await params).id);
  if (!id.success) notFound();
  await requireRole("doctor", `/doctor/appointments/${id.data}`);
  // One call for each view: the database logs it.
  const [{ language, t }, record, specialties] = await Promise.all([
    getI18n(),
    openRecord(id.data),
    listSpecialties(),
  ]);
  if (!record) notFound();

  const r = t.record;
  const { appointment, symptomCheck: check } = record;
  const lines = summarise(record.intake?.answers);

  return (
    <>
      <h1 className="text-2xl font-semibold">{r.title}</h1>
      <p className="mt-2">
        {r.patient}: <bdi className="font-medium">{record.patient.fullName}</bdi>
      </p>
      <p className="text-muted">
        {formatDate(appointment.startsAt, language)}
        {t.doctors.separator}
        {formatTime(appointment.startsAt, language)}
      </p>

      <Card className="mt-4">
        <h2 className="text-lg font-semibold">{r.intake}</h2>
        {lines.length > 0 ? <SummaryList lines={lines} t={t} /> : <p className="mt-2">{r.noIntake}</p>}
      </Card>

      <Card className="mt-4">
        <h2 className="text-lg font-semibold">{r.check}</h2>
        {check ? (
          <>
            <p className="mt-1 font-medium">{r.checkNote}</p>
            <p dir="auto" className="mt-2 whitespace-pre-wrap break-words">
              {check.inputText}
            </p>
            {check.ageYears !== null && (
              <p className="mt-2">
                {r.age}: {check.ageYears}
              </p>
            )}
            {(check.urgency === "soon" || check.urgency === "routine") && (
              <p className="mt-2">
                {t.symptoms.urgencyTitle}: {check.urgency === "soon" ? t.symptoms.soon : t.symptoms.routine}
              </p>
            )}
            {check.results.length > 0 && (
              <>
                <p className="mt-2 text-muted">{r.suggested}</p>
                <ol className="list-decimal ps-6">
                  {check.results.map((result) => {
                    const specialty = specialties.find((value) => value.id === result.id);
                    return <li key={result.id}>{specialty ? nameOf(language, specialty) : result.id}</li>;
                  })}
                </ol>
              </>
            )}
          </>
        ) : (
          <p className="mt-2">{r.noCheck}</p>
        )}
      </Card>

      <VisitNoteForm
        visitId={appointment.id}
        note={record.visitNote?.note ?? ""}
        followUpDate={record.visitNote?.followUpDate ?? ""}
        status={appointment.status}
      />
      <Link href="/doctor" prefetch={false} className={`mt-4 ${buttonClass("secondary")}`}>
        {r.back}
      </Link>
    </>
  );
}
