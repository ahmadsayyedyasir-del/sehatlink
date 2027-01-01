import Link from "next/link";
import { Badge } from "@/components/Badge";
import { buttonClass } from "@/components/Button";
import { Card } from "@/components/Card";
import { EmptyState } from "@/components/EmptyState";
import { requireRole } from "@/lib/auth/current-user";
import { listVisits, type Visit } from "@/lib/booking/appointments";
import { visitState } from "@/lib/booking/group";
import { getI18n } from "@/lib/i18n/server";
import { formatDate, formatTime, karachiDay } from "@/lib/time";

export default async function DoctorPage() {
  const user = await requireRole("doctor");
  const [{ language, t }, visits] = await Promise.all([getI18n(), listVisits(user)]);
  const now = new Date();
  const today = karachiDay(now);
  const active = visits
    .filter((visit) => visit.status !== "cancelled")
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  const r = t.record;

  const list = (items: Visit[], title: string, text: string) => (
    <div className="mt-2 flex flex-col gap-4">
      {items.length === 0 && <EmptyState title={title} text={text} />}
      {items.map((visit) => (
        <Card key={visit.id}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold">
              {formatDate(visit.startsAt, language)}
              {t.doctors.separator}
              {formatTime(visit.startsAt, language)}
            </h3>
            <Badge>{t.booking.states[visitState(visit, now)]}</Badge>
          </div>
          <p className="mt-1">
            <bdi>{visit.patientName}</bdi>
          </p>
          {/* Opening a record is logged, so it must not be fetched ahead of a click. */}
          <Link href={`/doctor/appointments/${visit.id}`} prefetch={false} className={`mt-2 ${buttonClass()}`}>
            {r.open}
          </Link>
        </Card>
      ))}
    </div>
  );

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">{t.dashboard.doctorTitle}</h1>
        <Badge>{t.dashboard.roleDoctor}</Badge>
      </div>
      <h2 className="mt-4 text-lg font-semibold">{r.today}</h2>
      {list(
        active.filter((visit) => karachiDay(visit.startsAt) === today),
        r.noTodayTitle,
        r.noTodayText,
      )}
      <h2 className="mt-6 text-lg font-semibold">{r.upcoming}</h2>
      {list(
        active.filter((visit) => karachiDay(visit.startsAt) > today),
        r.noUpcomingTitle,
        r.noUpcomingText,
      )}
    </>
  );
}
