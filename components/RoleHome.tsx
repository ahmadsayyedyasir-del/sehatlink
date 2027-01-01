import type { Role } from "@/lib/auth/paths";
import type { Dictionary } from "@/lib/i18n";
import { Badge } from "./Badge";
import { EmptyState } from "./EmptyState";

const keys = {
  patient: { title: "patientTitle", badge: "rolePatient" },
  doctor: { title: "doctorTitle", badge: "roleDoctor" },
  admin: { title: "adminTitle", badge: "roleAdmin" },
} as const;

/** The first page of each role until its features exist. */
export function RoleHome({ role, t }: { role: Role; t: Dictionary["dashboard"] }) {
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">{t[keys[role].title]}</h1>
        <Badge>{t[keys[role].badge]}</Badge>
      </div>
      <EmptyState title={t.emptyTitle} text={t.emptyText} />
    </>
  );
}
