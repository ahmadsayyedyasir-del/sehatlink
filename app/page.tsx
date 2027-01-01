import Link from "next/link";
import { buttonClass } from "@/components/Button";
import { Card } from "@/components/Card";
import { getI18n } from "@/lib/i18n/server";

export default async function HomePage() {
  const { t } = await getI18n();
  return (
    <Card>
      <h1 className="text-2xl font-semibold">{t.common.appName}</h1>
      <p className="mt-2">{t.common.homeTagline}</p>
      <Link href="/doctors" className={`mt-4 ${buttonClass()}`}>
        {t.doctors.findDoctor}
      </Link>
      <p className="mt-4 text-muted">{t.common.guidanceNotice}</p>
    </Card>
  );
}
