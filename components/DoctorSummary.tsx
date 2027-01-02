import { fill, nameOf, type Dictionary, type Language } from "@/lib/i18n";
import type { Doctor } from "@/lib/doctors/queries";
import type { Area } from "@/lib/doctors/values";
import { Badge } from "./Badge";

/** "Gulberg, Lahore" in the current language. An area without a translation is shown as stored. */
export function place(clinic: { area: string; city: string }, t: Dictionary["doctors"]) {
  const area = t.areas[clinic.area as Area] ?? clinic.area;
  const city = t.cities[clinic.city as keyof typeof t.cities] ?? clinic.city;
  return `${area}${t.separator}${city}`;
}

export function DoctorSummary({
  doctor,
  name,
  language,
  t,
}: {
  doctor: Doctor;
  name: React.ReactNode;
  language: Language;
  t: Dictionary["doctors"];
}) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {name}
        {doctor.isDemo && <Badge>{t.demo}</Badge>}
      </div>
      <p className="font-medium">{nameOf(language, doctor.specialty)}</p>
      <p>
        {nameOf(language, doctor.clinic)} · {place(doctor.clinic, t)}
      </p>
      <p lang="en" dir="ltr" className="text-muted rtl:text-end">
        {doctor.qualifications}
      </p>
      <p className="text-muted">
        {fill(t.experience, "years", doctor.experienceYears)} · {t[doctor.gender]}
      </p>
      <p>
        {t.fee}: {fill(t.rupees, "amount", doctor.feePkr)}
      </p>
      <p>
        {doctor.ratingCount > 0 && doctor.ratingAvg !== null
          ? `${t.rating}: ${fill(
              fill(doctor.ratingCount === 1 ? t.ratingOne : t.ratingMany, "average", doctor.ratingAvg.toFixed(1)),
              "count",
              doctor.ratingCount,
            )}`
          : t.noRatings}
      </p>
    </>
  );
}
