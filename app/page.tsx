import { Card } from "@/components/Card";
import { getI18n } from "@/lib/i18n/server";

export default async function HomePage() {
  const { t } = await getI18n();
  return (
    <Card>
      <h1 className="text-2xl font-semibold">{t.common.appName}</h1>
      <p className="mt-2">{t.common.homeTagline}</p>
      <p className="mt-4 text-muted">{t.common.guidanceNotice}</p>
    </Card>
  );
}
