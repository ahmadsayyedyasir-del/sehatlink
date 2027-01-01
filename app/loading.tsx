import { getI18n } from "@/lib/i18n/server";

export default async function Loading() {
  const { t } = await getI18n();
  return (
    <p role="status" className="text-muted">
      {t.common.loading}
    </p>
  );
}
