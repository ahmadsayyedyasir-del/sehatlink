import Link from "next/link";
import { notFound } from "next/navigation";
import { Alert } from "@/components/Alert";
import { buttonClass } from "@/components/Button";
import { Card } from "@/components/Card";
import { ConfirmBooking } from "@/components/ConfirmBooking";
import { DoctorSummary, place } from "@/components/DoctorSummary";
import { EmptyState } from "@/components/EmptyState";
import { getCurrentUser } from "@/lib/auth/current-user";
import { canLinkCheck } from "@/lib/booking/checks";
import { getDoctor, getOpenSlots } from "@/lib/doctors/queries";
import { fill, nameOf } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { formatDate, formatShortDate, formatTime, karachiDay, nextDays, startOfDay } from "@/lib/time";
import { checkParam, idSchema, withCheck } from "@/lib/validation/booking";

export default async function DoctorPage({ params, searchParams }: PageProps<"/doctors/[id]">) {
  const id = idSchema.safeParse((await params).id);
  if (!id.success) notFound();
  const query = await searchParams;

  const now = new Date();
  const days = nextDays(now, 14);
  const end = new Date(startOfDay(days[days.length - 1]).getTime() + 24 * 60 * 60_000);
  const [{ language, t }, doctor, slots, user] = await Promise.all([
    getI18n(),
    getDoctor(id.data),
    getOpenSlots(id.data, now, end),
    getCurrentUser(),
  ]);
  if (!doctor) notFound();

  const selected = slots.find((slot) => slot.id === query.slot);
  const day = selected
    ? karachiDay(selected.startsAt)
    : (days.find((value) => value === query.day) ?? (slots[0] ? karachiDay(slots[0].startsAt) : days[0]));
  const check = checkParam(query.check);
  const dayPath = withCheck(`/doctors/${doctor.id}?day=${day}`, check);
  // Only the patient's own check is attached, and only on the confirm step.
  const attached =
    selected && check && user?.role === "patient" && (await canLinkCheck(check, user.id)) ? check : undefined;
  // A chosen time that is no longer free was booked while the visitor signed in or waited.
  const gone =
    query.error === "SLOT_IN_PAST" || query.error === "SLOT_TAKEN"
      ? query.error
      : query.slot && !selected
        ? "SLOT_TAKEN"
        : undefined;
  const times = slots.filter((slot) => karachiDay(slot.startsAt) === day);
  const b = t.booking;
  const d = t.doctors;

  return (
    <>
      <Card>
        <DoctorSummary
          doctor={doctor}
          language={language}
          t={d}
          name={<h1 className="text-2xl font-semibold">{nameOf(language, doctor)}</h1>}
        />
      </Card>

      {gone && (
        <div className="mt-4">
          <Alert>{b.errors[gone]}</Alert>
        </div>
      )}

      {selected ? (
        <Card className="mt-4">
          <h2 className="text-lg font-semibold">{b.confirmTitle}</h2>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
            <dt className="text-muted">{b.doctor}</dt>
            <dd>{nameOf(language, doctor)}</dd>
            <dt className="text-muted">{b.clinic}</dt>
            <dd>
              {nameOf(language, doctor.clinic)}
              {d.separator}
              {place(doctor.clinic, d)}
            </dd>
            <dt className="text-muted">{b.date}</dt>
            <dd>{formatDate(selected.startsAt, language)}</dd>
            <dt className="text-muted">{b.time}</dt>
            <dd>{formatTime(selected.startsAt, language)}</dd>
            <dt className="text-muted">{b.fee}</dt>
            <dd>{fill(d.rupees, "amount", doctor.feePkr)}</dd>
          </dl>
          <p className="mt-2 font-medium">{b.payAtClinic}</p>
          <div className="mt-4 flex flex-col gap-2">
            {!user && (
              <Link
                href={`/sign-in?next=${encodeURIComponent(`${dayPath}&slot=${selected.id}`)}`}
                className={buttonClass()}
              >
                {b.signInToBook}
              </Link>
            )}
            {user?.role === "patient" && (
              <ConfirmBooking slotId={selected.id} backPath={dayPath} checkId={attached} />
            )}
            {user && user.role !== "patient" && <Alert>{b.patientsOnly}</Alert>}
            <Link href={dayPath} className={buttonClass("secondary")}>
              {b.back}
            </Link>
          </div>
        </Card>
      ) : (
        <>
          <h2 className="mt-6 text-lg font-semibold">{d.days}</h2>
          <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-7">
            {days.map((value) => (
              <li key={value}>
                <Link
                  href={withCheck(`/doctors/${doctor.id}?day=${value}`, check)}
                  aria-current={value === day ? "date" : undefined}
                  scroll={false}
                  className="flex min-h-11 h-full items-center justify-center rounded-lg border border-line bg-white px-1 text-center aria-[current=date]:border-primary aria-[current=date]:bg-primary aria-[current=date]:text-white"
                >
                  {formatShortDate(startOfDay(value).toISOString(), language)}
                </Link>
              </li>
            ))}
          </ul>

          <h2 className="mt-6 text-lg font-semibold">{d.times}</h2>
          {times.length === 0 ? (
            <div className="mt-2">
              <EmptyState title={d.noTimesTitle} text={d.noTimesText} />
            </div>
          ) : (
            <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
              {times.map((slot) => (
                <li key={slot.id}>
                  <Link href={`${dayPath}&slot=${slot.id}`} className={`w-full ${buttonClass("secondary")}`}>
                    {formatTime(slot.startsAt, language)}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}
