import Link from "next/link";
import { buttonClass } from "@/components/Button";
import { Card } from "@/components/Card";
import { DeleteCheckButton } from "@/components/DeleteCheckButton";
import { EmptyState } from "@/components/EmptyState";
import { requireRole } from "@/lib/auth/current-user";
import { listVisits } from "@/lib/booking/appointments";
import { listSpecialties } from "@/lib/doctors/queries";
import { listChecks, listUsedCheckIds } from "@/lib/history/checks";
import { historyEntries, suggestedIds } from "@/lib/history/entries";
import { fill, nameOf } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { formatFullDate } from "@/lib/time";
import { listNotes } from "@/lib/visits/notes";
import { listRatings } from "@/lib/visits/ratings";

export default async function HistoryPage() {
  const user = await requireRole("patient", "/patient/history");
  const [{ language, t }, visits, notes, ratings, checks, used, specialties] = await Promise.all([
    getI18n(),
    listVisits(user),
    listNotes(),
    listRatings(),
    listChecks(user.id),
    listUsedCheckIds(user.id),
    listSpecialties(),
  ]);
  const h = t.history;
  const entries = historyEntries(visits, checks);

  const specialtyName = (id: string) => {
    const found = specialties.find((specialty) => specialty.id === id);
    return found ? nameOf(language, found) : id;
  };

  return (
    <>
      <h1 className="text-2xl font-semibold">{h.title}</h1>
      <p className="mt-2 font-medium">{t.common.guidanceNotice}</p>
      <div className="mt-4 flex flex-col gap-4">
        {entries.length === 0 && <EmptyState title={h.emptyTitle} text={h.emptyText} />}
        {entries.map((entry) => {
          if (entry.type === "visit") {
            const { visit } = entry;
            const note = notes.get(visit.id);
            const stars = ratings.get(visit.id);
            return (
              <Card key={visit.id} data-visit={visit.id}>
                <h2 className="text-lg font-semibold">
                  {h.visit}
                  {t.doctors.separator}
                  {formatFullDate(entry.at, language)}
                </h2>
                <p className="mt-1">
                  {nameOf(language, visit.doctor)}
                  {t.doctors.separator}
                  {nameOf(language, visit.doctor.specialty)}
                </p>
                {note && (
                  <>
                    <p className="mt-2 font-semibold">{t.record.yourNote}</p>
                    <p dir="auto" className="whitespace-pre-wrap break-words">
                      {note.note}
                    </p>
                    {note.followUpDate && (
                      <p className="mt-1 font-medium">
                        {t.record.followUpOn}: {formatFullDate(`${note.followUpDate}T12:00:00Z`, language)}
                      </p>
                    )}
                  </>
                )}
                {stars !== undefined && (
                  <p className="mt-2">
                    {h.yourRating}: {stars === 1 ? t.booking.starOne : fill(t.booking.starMany, "count", stars)}
                  </p>
                )}
              </Card>
            );
          }

          const { check } = entry;
          const ids = suggestedIds(check.results);
          return (
            <Card key={check.id} data-check={check.id}>
              <h2 className="text-lg font-semibold">
                {h.check}
                {t.doctors.separator}
                {formatFullDate(entry.at, language)}
              </h2>
              <p className="mt-2 text-muted">{h.yourWords}</p>
              <p dir="auto" className="whitespace-pre-wrap break-words">
                {check.text}
              </p>
              {check.kind === "emergency" ? (
                <p className="mt-2 font-semibold text-danger">{h.emergencyGiven}</p>
              ) : ids === null ? (
                <p className="mt-2">{h.unreadable}</p>
              ) : ids.length === 0 ? (
                <p className="mt-2">{h.nothingSuggested}</p>
              ) : (
                <>
                  <p className="mt-2 text-muted">{h.suggested}</p>
                  <ol className="list-decimal ps-6">
                    {ids.map((id) => (
                      <li key={id}>{specialtyName(id)}</li>
                    ))}
                  </ol>
                </>
              )}
              {used.has(check.id) ? (
                <p className="mt-3 text-muted">{h.inUse}</p>
              ) : (
                <DeleteCheckButton checkId={check.id} />
              )}
            </Card>
          );
        })}
      </div>
      <Link href="/patient" className={`mt-4 ${buttonClass("secondary")}`}>
        {h.back}
      </Link>
    </>
  );
}
