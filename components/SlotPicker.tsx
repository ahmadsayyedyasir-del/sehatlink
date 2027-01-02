import Link from "next/link";
import type { Language, Dictionary } from "@/lib/i18n";
import { formatShortDate, formatTime, startOfDay } from "@/lib/time";
import { buttonClass } from "./Button";
import { EmptyState } from "./EmptyState";

/** The days and the free times of the open day. Booking and moving a visit both use it. */
export function SlotPicker({
  days,
  day,
  times,
  dayHref,
  slotHref,
  language,
  t,
}: {
  days: string[];
  day: string;
  times: { id: string; startsAt: string }[];
  dayHref: (day: string) => string;
  slotHref: (slotId: string) => string;
  language: Language;
  t: Dictionary["doctors"];
}) {
  return (
    <>
      <h2 className="mt-6 text-lg font-semibold">{t.days}</h2>
      <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-7">
        {days.map((value) => (
          <li key={value}>
            <Link
              href={dayHref(value)}
              aria-current={value === day ? "date" : undefined}
              scroll={false}
              className="flex min-h-11 h-full items-center justify-center rounded-lg border border-line bg-white px-1 text-center aria-[current=date]:border-primary aria-[current=date]:bg-primary aria-[current=date]:text-white"
            >
              {formatShortDate(startOfDay(value).toISOString(), language)}
            </Link>
          </li>
        ))}
      </ul>

      <h2 className="mt-6 text-lg font-semibold">{t.times}</h2>
      {times.length === 0 ? (
        <div className="mt-2">
          <EmptyState title={t.noTimesTitle} text={t.noTimesText} />
        </div>
      ) : (
        <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {times.map((slot) => (
            <li key={slot.id}>
              <Link href={slotHref(slot.id)} className={`w-full ${buttonClass("secondary")}`}>
                {formatTime(slot.startsAt, language)}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
