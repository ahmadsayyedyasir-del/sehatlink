import { Alert } from "@/components/Alert";
import { CancelButton } from "@/components/CancelButton";
import { EmptyState } from "@/components/EmptyState";
import { VisitCard } from "@/components/VisitCard";
import { requireRole } from "@/lib/auth/current-user";
import { listVisits } from "@/lib/booking/appointments";
import { splitVisits } from "@/lib/booking/group";
import { getI18n } from "@/lib/i18n/server";

export default async function AppointmentsPage({ searchParams }: PageProps<"/patient/appointments">) {
  const user = await requireRole("patient", "/patient/appointments");
  const [{ language, t }, visits, query] = await Promise.all([getI18n(), listVisits(user), searchParams]);
  const { upcoming, past } = splitVisits(visits, new Date());
  const b = t.booking;
  const booked = upcoming.find((visit) => visit.id === query.booked);

  return (
    <>
      <h1 className="text-2xl font-semibold">{b.appointments}</h1>
      {booked && (
        <div className="mt-4">
          <Alert tone="success">{b.booked}</Alert>
        </div>
      )}

      <h2 className="mt-6 text-lg font-semibold">{b.upcoming}</h2>
      <div className="mt-2 flex flex-col gap-4">
        {upcoming.length === 0 && <EmptyState title={b.noUpcomingTitle} text={b.noUpcomingText} />}
        {upcoming.map((visit) => (
          <VisitCard key={visit.id} visit={visit} language={language} t={t} highlight={visit === booked}>
            <CancelButton visitId={visit.id} />
          </VisitCard>
        ))}
      </div>

      <h2 className="mt-6 text-lg font-semibold">{b.past}</h2>
      <div className="mt-2 flex flex-col gap-4">
        {past.length === 0 && <EmptyState title={b.noPastTitle} text={b.noPastText} />}
        {past.map((visit) => (
          <VisitCard key={visit.id} visit={visit} language={language} t={t} />
        ))}
      </div>
    </>
  );
}
