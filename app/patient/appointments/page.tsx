import Link from "next/link";
import { Alert } from "@/components/Alert";
import { buttonClass } from "@/components/Button";
import { CancelButton } from "@/components/CancelButton";
import { EmptyState } from "@/components/EmptyState";
import { StarRating } from "@/components/StarRating";
import { VisitCard } from "@/components/VisitCard";
import { requireRole } from "@/lib/auth/current-user";
import { listVisits } from "@/lib/booking/appointments";
import { splitVisits } from "@/lib/booking/group";
import { getI18n } from "@/lib/i18n/server";
import { formatDate } from "@/lib/time";
import { listNotes } from "@/lib/visits/notes";
import { listRatings } from "@/lib/visits/ratings";

export default async function AppointmentsPage({ searchParams }: PageProps<"/patient/appointments">) {
  const user = await requireRole("patient", "/patient/appointments");
  const [{ language, t }, visits, notes, ratings, query] = await Promise.all([
    getI18n(),
    listVisits(user),
    listNotes(),
    listRatings(),
    searchParams,
  ]);
  const { upcoming, past } = splitVisits(visits, new Date());
  const b = t.booking;
  const booked = upcoming.find((visit) => visit.id === query.booked);
  const moved = upcoming.find((visit) => visit.id === query.moved);

  return (
    <>
      <h1 className="text-2xl font-semibold">{b.appointments}</h1>
      {booked && (
        <div className="mt-4">
          <Alert tone="success">{b.booked}</Alert>
          <Link href={`/patient/intake/${booked.id}`} className={`mt-2 ${buttonClass()}`}>
            {t.intake.fill}
          </Link>
        </div>
      )}

      {moved && (
        <div className="mt-4">
          <Alert tone="success">{b.moved}</Alert>
        </div>
      )}

      <h2 className="mt-6 text-lg font-semibold">{b.upcoming}</h2>
      <div className="mt-2 flex flex-col gap-4">
        {upcoming.length === 0 && <EmptyState title={b.noUpcomingTitle} text={b.noUpcomingText} />}
        {upcoming.map((visit) => (
          <VisitCard key={visit.id} visit={visit} language={language} t={t} highlight={visit === booked || visit === moved}>
            <div className="mt-2">
              <Link href={`/patient/intake/${visit.id}`} className={buttonClass("secondary")}>
                {t.intake.fill}
              </Link>
            </div>
            <CancelButton visitId={visit.id}>
              {visit.doctor.hasPage && (
                <Link href={`/patient/reschedule/${visit.id}`} className={buttonClass("secondary")}>
                  {b.changeTime}
                </Link>
              )}
            </CancelButton>
          </VisitCard>
        ))}
      </div>

      <h2 className="mt-6 text-lg font-semibold">{b.past}</h2>
      <div className="mt-2 flex flex-col gap-4">
        {past.length === 0 && <EmptyState title={b.noPastTitle} text={b.noPastText} />}
        {past.map((visit) => {
          const note = notes.get(visit.id);
          return (
            <VisitCard key={visit.id} visit={visit} language={language} t={t}>
              {note && (
                <div className="mt-2 border-t border-line pt-2">
                  <p className="font-semibold">{t.record.yourNote}</p>
                  <p dir="auto" className="whitespace-pre-wrap break-words">
                    {note.note}
                  </p>
                  {note.followUpDate && (
                    <p className="mt-1 font-medium">
                      {t.record.followUpOn}: {formatDate(`${note.followUpDate}T12:00:00Z`, language)}
                    </p>
                  )}
                </div>
              )}
              {visit.status === "completed" && <StarRating visitId={visit.id} saved={ratings.get(visit.id) ?? null} />}
            </VisitCard>
          );
        })}
      </div>
    </>
  );
}
