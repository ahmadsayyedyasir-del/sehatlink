import Link from "next/link";
import { Badge } from "@/components/Badge";
import { buttonClass } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { VisitCard } from "@/components/VisitCard";
import { requireRole } from "@/lib/auth/current-user";
import { listVisits } from "@/lib/booking/appointments";
import { splitVisits } from "@/lib/booking/group";
import { getI18n } from "@/lib/i18n/server";

export default async function PatientPage() {
  const user = await requireRole("patient");
  const [{ language, t }, visits] = await Promise.all([getI18n(), listVisits(user)]);
  const next = splitVisits(visits, new Date()).upcoming[0];

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">{t.dashboard.patientTitle}</h1>
        <Badge>{t.dashboard.rolePatient}</Badge>
      </div>
      <h2 className="mb-2 text-lg font-semibold">{t.booking.nextVisit}</h2>
      {next ? (
        <VisitCard visit={next} language={language} t={t} />
      ) : (
        <EmptyState title={t.booking.noUpcomingTitle} text={t.booking.noUpcomingText} />
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href="/patient/appointments" className={buttonClass("secondary")}>
          {t.booking.appointments}
        </Link>
        <Link href="/doctors" className={buttonClass()}>
          {t.doctors.findDoctor}
        </Link>
      </div>
    </>
  );
}
