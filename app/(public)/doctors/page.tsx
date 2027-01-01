import { cookies } from "next/headers";
import Link from "next/link";
import { Button, buttonClass } from "@/components/Button";
import { Card } from "@/components/Card";
import { DoctorSummary } from "@/components/DoctorSummary";
import { EmptyState } from "@/components/EmptyState";
import { Input } from "@/components/Input";
import { NearControl } from "@/components/NearControl";
import { Select } from "@/components/Select";
import { listAreaCentres, listDoctors, listSpecialties } from "@/lib/doctors/queries";
import { areas, genders, specialtyIds } from "@/lib/doctors/values";
import { fill, nameOf } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { NEAR_COOKIE, parseNear } from "@/lib/ranking/location";
import { formatDate, formatTime } from "@/lib/time";
import { checkParam, lenientFilters, withCheck } from "@/lib/validation/booking";

export default async function DoctorsPage({ searchParams }: PageProps<"/doctors">) {
  const query = await searchParams;
  const filters = lenientFilters(query);
  const check = checkParam(query.check);
  const near = parseNear((await cookies()).get(NEAR_COOKIE)?.value);
  const [{ language, t }, doctors, specialties, centres] = await Promise.all([
    getI18n(),
    listDoctors(filters, near),
    listSpecialties(),
    // Without the areas the list still works, only the area choice is empty.
    listAreaCentres().catch(() => []),
  ]);
  const d = t.doctors;
  const any = { value: "", label: d.any };

  return (
    <>
      <h1 className="text-2xl font-semibold">{d.findDoctor}</h1>

      <Card className="mt-4">
        <h2 className="text-lg font-semibold">{d.filters}</h2>
        {/* A plain GET form: the filters stay in the address. The key resets the fields. */}
        <form key={JSON.stringify(filters)} action="/doctors" className="mt-2 grid gap-4 sm:grid-cols-2">
          {check && <input type="hidden" name="check" value={check} />}
          <Select
            label={d.specialty}
            name="specialty"
            defaultValue={filters.specialty ?? ""}
            options={[
              any,
              ...specialties
                .filter((s) => (specialtyIds as readonly string[]).includes(s.id))
                .map((s) => ({ value: s.id, label: nameOf(language, s) })),
            ]}
          />
          <Select
            label={d.area}
            name="area"
            defaultValue={filters.area ?? ""}
            options={[any, ...areas.map((area) => ({ value: area, label: d.areas[area] }))]}
          />
          <Select
            label={d.gender}
            name="gender"
            defaultValue={filters.gender ?? ""}
            options={[any, ...genders.map((gender) => ({ value: gender, label: d[gender] }))]}
          />
          <Input
            label={d.maxFee}
            name="maxFee"
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            defaultValue={filters.maxFee ?? ""}
          />
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <Button type="submit">{d.apply}</Button>
            <Link href={withCheck("/doctors", check)} className={buttonClass("secondary")}>
              {d.clear}
            </Link>
          </div>
        </form>
      </Card>

      <NearControl centres={centres} isSet={near !== null} />

      <p className="mt-4 font-medium">{!filters.specialty ? d.orderNext : near ? d.orderBoth : d.orderFree}</p>

      <div className="mt-4 flex flex-col gap-4">
        {doctors.length === 0 && <EmptyState title={d.emptyTitle} text={d.emptyText} />}
        {doctors.map((doctor) => (
          <Card key={doctor.id}>
            <DoctorSummary
              doctor={doctor}
              language={language}
              t={d}
              name={
                <h2 className="text-lg font-semibold">
                  <Link href={withCheck(`/doctors/${doctor.id}`, check)} className="text-primary underline">
                    {nameOf(language, doctor)}
                  </Link>
                </h2>
              }
            />
            <p className="mt-2 font-medium">
              {doctor.nextSlot
                ? `${d.nextSlot}: ${formatDate(doctor.nextSlot, language)}${d.separator}${formatTime(doctor.nextSlot, language)}`
                : d.noSlot}
            </p>
            {doctor.reasons.distanceKm !== null && (
              <p>{fill(d.away, "km", Math.max(1, Math.round(doctor.reasons.distanceKm)))}</p>
            )}
          </Card>
        ))}
      </div>
    </>
  );
}
