import Link from "next/link";
import type { Visit } from "@/lib/booking/appointments";
import { nameOf, type Dictionary, type Language } from "@/lib/i18n";
import { formatDate, formatFullDate, formatTime } from "@/lib/time";
import type { Reminder } from "@/lib/visits/reminders";
import { buttonClass } from "./Button";
import { Card } from "./Card";

export function Reminders({
  reminders,
  language,
  t,
}: {
  reminders: Reminder<Visit>[];
  language: Language;
  t: Dictionary;
}) {
  const r = t.reminders;
  if (reminders.length === 0) return null;
  return (
    <section aria-labelledby="reminders" className="mb-6">
      <h2 id="reminders" className="text-lg font-semibold">
        {r.title}
      </h2>
      <p className="text-muted">{r.onlyHere}</p>
      <ul className="mt-2 flex flex-col gap-4">
        {reminders.map((reminder) => {
          const { visit } = reminder;
          return (
            <li key={`${reminder.kind}-${visit.id}`} data-reminder={reminder.kind}>
              <Card className="border-2 border-primary">
                {reminder.kind === "visit" ? (
                  <>
                    <h3 className="font-semibold">{r.visit}</h3>
                    <p>{nameOf(language, visit.doctor)}</p>
                    <p>
                      {formatDate(visit.startsAt, language)}
                      {t.doctors.separator}
                      {formatTime(visit.startsAt, language)}
                    </p>
                    {reminder.intakeMissing && (
                      <>
                        <p className="mt-2 font-medium">{r.intakeMissing}</p>
                        <Link href={`/patient/intake/${visit.id}`} className={`mt-2 ${buttonClass()}`}>
                          {t.intake.fill}
                        </Link>
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <h3 className="font-semibold">{r.followUp}</h3>
                    <p>{nameOf(language, visit.doctor)}</p>
                    <p>
                      {t.record.followUpOn}: {formatFullDate(`${reminder.date}T12:00:00Z`, language)}
                    </p>
                    {reminder.passed && <p className="mt-2 font-medium text-soon">{r.passed}</p>}
                    {visit.doctor.hasPage && (
                      <Link href={`/doctors/${visit.doctor.id}`} className={`mt-2 ${buttonClass("secondary")}`}>
                        {r.bookAgain}
                      </Link>
                    )}
                  </>
                )}
              </Card>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
