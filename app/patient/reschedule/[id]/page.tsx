import Link from "next/link";
import { notFound } from "next/navigation";
import { Alert } from "@/components/Alert";
import { buttonClass } from "@/components/Button";
import { Card } from "@/components/Card";
import { ConfirmMove } from "@/components/ConfirmMove";
import { SlotPicker } from "@/components/SlotPicker";
import { requireRole } from "@/lib/auth/current-user";
import { listVisits } from "@/lib/booking/appointments";
import { bookingWindow, openDay } from "@/lib/booking/days";
import { visitState } from "@/lib/booking/group";
import { getOpenSlots } from "@/lib/doctors/queries";
import { nameOf } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { formatDate, formatTime, karachiDay } from "@/lib/time";
import { idSchema } from "@/lib/validation/booking";

export default async function ReschedulePage({ params, searchParams }: PageProps<"/patient/reschedule/[id]">) {
  const id = idSchema.safeParse((await params).id);
  if (!id.success) notFound();
  const path = `/patient/reschedule/${id.data}`;
  const user = await requireRole("patient", path);
  const [{ language, t }, visits, query] = await Promise.all([getI18n(), listVisits(user), searchParams]);
  // Only the patient's own visits are in the list.
  const visit = visits.find((item) => item.id === id.data);
  if (!visit) notFound();

  const b = t.booking;
  const when = (time: string) => `${formatDate(time, language)}${t.doctors.separator}${formatTime(time, language)}`;
  // In the narrow columns the date and the time each get a line, so neither breaks in the middle.
  const stacked = (time: string) => (
    <>
      <span className="block">{formatDate(time, language)}</span>
      <span className="block">{formatTime(time, language)}</span>
    </>
  );
  const heading = (
    <>
      <h1 className="text-2xl font-semibold">{b.changeTitle}</h1>
      <p className="mt-2">
        {nameOf(language, visit.doctor)}
        {t.doctors.separator}
        {nameOf(language, visit.doctor.specialty)}
      </p>
    </>
  );
  const toVisits = (
    <Link href="/patient/appointments" className={`mt-4 ${buttonClass("secondary")}`}>
      {b.appointments}
    </Link>
  );

  const now = new Date();
  if (visitState(visit, now) !== "upcoming" || !visit.doctor.hasPage) {
    return (
      <>
        {heading}
        <div className="mt-4">
          <Alert>{b.errors.NOT_RESCHEDULABLE}</Alert>
        </div>
        {toVisits}
      </>
    );
  }

  const { days, end } = bookingWindow(now);
  const slots = await getOpenSlots(visit.doctor.id, now, end);
  const selected = slots.find((slot) => slot.id === query.slot);
  const day = openDay(days, slots, selected, query.day);
  const dayPath = `${path}?day=${day}`;
  // A chosen time that is no longer free was booked while the patient looked at it.
  const gone =
    query.error === "SLOT_IN_PAST" || query.error === "SLOT_TAKEN"
      ? query.error
      : query.slot && !selected
        ? "SLOT_TAKEN"
        : undefined;

  return (
    <>
      {heading}
      {gone && (
        <div className="mt-4">
          <Alert>
            {b.errors[gone]} {b.oldKept}
          </Alert>
        </div>
      )}
      {selected ? (
        <Card className="mt-4">
          <h2 className="text-lg font-semibold">{b.confirmChange}</h2>
          <dl className="mt-2 grid grid-cols-2 gap-4">
            <div>
              <dt className="text-muted">{b.currentTime}</dt>
              <dd>{stacked(visit.startsAt)}</dd>
            </div>
            <div>
              <dt className="text-muted">{b.newTime}</dt>
              <dd className="font-semibold">{stacked(selected.startsAt)}</dd>
            </div>
          </dl>
          <div className="mt-4 flex flex-col gap-2">
            <ConfirmMove visitId={visit.id} slotId={selected.id} backPath={dayPath} />
            <Link href={dayPath} className={buttonClass("secondary")}>
              {b.back}
            </Link>
          </div>
        </Card>
      ) : (
        <>
          <p className="mt-2 font-medium">
            {b.currentTime}: {when(visit.startsAt)}
          </p>
          <SlotPicker
            days={days}
            day={day}
            times={slots.filter((slot) => karachiDay(slot.startsAt) === day)}
            dayHref={(value) => `${path}?day=${value}`}
            slotHref={(slotId) => `${dayPath}&slot=${slotId}`}
            language={language}
            t={t.doctors}
          />
          {toVisits}
        </>
      )}
    </>
  );
}
