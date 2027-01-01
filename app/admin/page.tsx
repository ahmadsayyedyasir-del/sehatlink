import { RoleHome } from "@/components/RoleHome";
import { requireRole } from "@/lib/auth/current-user";
import { getI18n } from "@/lib/i18n/server";

export default async function AdminPage() {
  await requireRole("admin");
  const { t } = await getI18n();
  return <RoleHome role="admin" t={t.dashboard} />;
}
