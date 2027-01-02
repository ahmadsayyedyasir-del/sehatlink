import Link from "next/link";
import { notFound } from "next/navigation";
import { Alert } from "@/components/Alert";
import { buttonClass } from "@/components/Button";
import { SlotPicker } from "@/components/SlotPicker";
import { Card } from "@/components/Card";
import { ConfirmBooking } from "@/components/ConfirmBooking";
import { DoctorSummary, place } from "@/components/DoctorSummary";
import { getCurrentUser } from "@/lib/auth/current-user";
import { canLinkCheck } from "@/lib/booking/checks";
import { bookingWindow, openDay } from "@/lib/booking/days";
import { getDoctor, getOpenSlots } from "@/lib/doctors/queries";
import { fill, nameOf } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { formatDate, formatTime, karachiDay } from "@/lib/time";
import { checkParam, idSchema, withCheck } from "@/lib/validation/booking";

export default async function DoctorPage({ params, searchParams }: PageProps<"/doctors/[id]">) {
  const id = idSchema.safeParse((await params).id);
  if (!id.success) notFound();
  const query = await searchParams;

  const now = new Date();
  const { days, end } = bookingWindow(now);
  const [{ language, t }, doctor, slots, user] = await Promise.all([
    getI18n(),
    getDoctor(id.data),
    getOpenSlots(id.data, now, end),
    getCurrentUser(),
  ]);
  if (!doctor) notFound();

  const selected = slots.find((slot) => slot.id === query.slot);
  const day = openDay(days, slots, selected, query.day);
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
        <SlotPicker
          days={days}
          day={day}
          times={times}
          dayHref={(value) => withCheck(`/doctors/${doctor.id}?day=${value}`, check)}
          slotHref={(slotId) => `${dayPath}&slot=${slotId}`}
          language={language}
          t={d}
        />
      )}
    </>
  );
}
