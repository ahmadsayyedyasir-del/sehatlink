import Link from "next/link";
import { Button, buttonClass } from "@/components/Button";
import { Card } from "@/components/Card";
import { DoctorSummary } from "@/components/DoctorSummary";
import { EmptyState } from "@/components/EmptyState";
import { Input } from "@/components/Input";
import { Select } from "@/components/Select";
import { listDoctors, listSpecialties } from "@/lib/doctors/queries";
import { areas, genders, specialtyIds } from "@/lib/doctors/values";
import { nameOf } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { formatDate, formatTime } from "@/lib/time";
import { lenientFilters } from "@/lib/validation/booking";

export default async function DoctorsPage({ searchParams }: PageProps<"/doctors">) {
  const filters = lenientFilters(await searchParams);
  const [{ language, t }, doctors, specialties] = await Promise.all([
    getI18n(),
    listDoctors(filters),
    listSpecialties(),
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
            <Link href="/doctors" className={buttonClass("secondary")}>
              {d.clear}
            </Link>
          </div>
        </form>
      </Card>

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
                  <Link href={`/doctors/${doctor.id}`} className="text-primary underline">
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
          </Card>
        ))}
      </div>
    </>
  );
}
