import { RoleHome } from "@/components/RoleHome";
import { requireRole } from "@/lib/auth/current-user";
import { getI18n } from "@/lib/i18n/server";

export default async function DoctorPage() {
  await requireRole("doctor");
  const { t } = await getI18n();
  return <RoleHome role="doctor" t={t.dashboard} />;
}
