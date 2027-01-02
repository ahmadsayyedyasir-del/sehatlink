import { Badge } from "@/components/Badge";
import { Card } from "@/components/Card";
import { DoctorReview } from "@/components/DoctorReview";
import { place } from "@/components/DoctorSummary";
import { EmptyState } from "@/components/EmptyState";
import { listDoctorsForReview } from "@/lib/admin/doctors";
import { requireRole } from "@/lib/auth/current-user";
import { fill, nameOf } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { formatFullDate } from "@/lib/time";

const groups = ["pending", "approved", "rejected"] as const;

export default async function AdminPage() {
  await requireRole("admin");
  const [{ language, t }, doctors] = await Promise.all([getI18n(), listDoctorsForReview()]);
  const a = t.admin;
  const d = t.doctors;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">{t.dashboard.adminTitle}</h1>
        <Badge>{t.dashboard.roleAdmin}</Badge>
      </div>

      {groups.map((group) => {
        const list = doctors.filter((doctor) => doctor.status === group);
        const title = `${a[group]} (${list.length})`;
        const cards = (
          <div className="mt-2 flex flex-col gap-4">
            {list.length === 0 && <EmptyState title={a.emptyGroupTitle} text={a.emptyGroup} />}
            {list.map((doctor) => (
              <Card key={doctor.id} data-doctor={doctor.id}>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold">{nameOf(language, doctor)}</h3>
                  {doctor.isDemo && <Badge>{d.demo}</Badge>}
                </div>
                <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                  <dt className="text-muted">{a.specialty}</dt>
                  <dd>{nameOf(language, doctor.specialty)}</dd>
                  <dt className="text-muted">{a.qualifications}</dt>
                  <dd lang="en" dir="ltr" className="rtl:text-end">
                    {doctor.qualifications}
                  </dd>
                  <dt className="text-muted">{a.experience}</dt>
                  <dd>{fill(d.experience, "years", doctor.experienceYears)}</dd>
                  <dt className="text-muted">{a.clinic}</dt>
                  <dd>
                    {nameOf(language, doctor.clinic)} · {place(doctor.clinic, d)}
                  </dd>
                  <dt className="text-muted">{a.gender}</dt>
                  <dd>{d[doctor.gender]}</dd>
                  <dt className="text-muted">{a.fee}</dt>
                  <dd>{fill(d.rupees, "amount", doctor.feePkr)}</dd>
                  <dt className="text-muted">{a.licence}</dt>
                  <dd>{doctor.licenceNo ? <bdi dir="ltr">{doctor.licenceNo}</bdi> : a.unknown}</dd>
                  {doctor.status === "approved" && (
                    <>
                      <dt className="text-muted">{a.approvedBy}</dt>
                      <dd>{doctor.approvedByName ? <bdi>{doctor.approvedByName}</bdi> : a.unknown}</dd>
                      <dt className="text-muted">{a.approvedOn}</dt>
                      <dd>{doctor.approvedAt ? formatFullDate(doctor.approvedAt, language) : a.unknown}</dd>
                    </>
                  )}
                </dl>
                {!doctor.licenceNo && <p className="mt-2 font-medium text-soon">{a.licenceMissing}</p>}
                <DoctorReview doctorId={doctor.id} status={doctor.status} hasLicence={doctor.licenceNo !== null} />
              </Card>
            ))}
          </div>
        );
        return (
          <section key={group} data-group={group}>
            {group === "approved" ? (
              // The long list, closed until it is asked for.
              <details className="mt-6">
                <summary className="min-h-11 cursor-pointer py-2">
                  <h2 className="inline text-lg font-semibold">{title}</h2>
                </summary>
                {cards}
              </details>
            ) : (
              <>
                <h2 className="mt-6 text-lg font-semibold">{title}</h2>
                {cards}
              </>
            )}
          </section>
        );
      })}
    </>
  );
}
