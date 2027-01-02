import Link from "next/link";
import type { Visit } from "@/lib/booking/appointments";
import { visitState } from "@/lib/booking/group";
import { fill, nameOf, type Dictionary, type Language } from "@/lib/i18n";
import { formatDate, formatTime } from "@/lib/time";
import { Badge } from "./Badge";
import { Card } from "./Card";
import { place } from "./DoctorSummary";

export function VisitCard({
  visit,
  language,
  t,
  highlight = false,
  children,
}: {
  visit: Visit;
  language: Language;
  t: Dictionary;
  highlight?: boolean;
  children?: React.ReactNode;
}) {
  const { doctor } = visit;
  return (
    <Card className={highlight ? "border-2 border-primary" : ""} data-visit={visit.id}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">
          {formatDate(visit.startsAt, language)}
          {t.doctors.separator}
          {formatTime(visit.startsAt, language)}
        </h3>
        <Badge>{t.booking.states[visitState(visit, new Date())]}</Badge>
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        {doctor.hasPage ? (
          <Link href={`/doctors/${doctor.id}`} className="text-primary underline">
            {nameOf(language, doctor)}
          </Link>
        ) : (
          <span>{nameOf(language, doctor)}</span>
        )}
        {doctor.isDemo && <Badge>{t.doctors.demo}</Badge>}
      </div>
      <p>{nameOf(language, doctor.specialty)}</p>
      <p>
        {nameOf(language, doctor.clinic)} · {place(doctor.clinic, t.doctors)}
      </p>
      <p className="text-muted">
        {t.booking.fee}: {fill(t.doctors.rupees, "amount", doctor.feePkr)} · {t.booking.payAtClinic}
      </p>
      {children}
    </Card>
  );
}
