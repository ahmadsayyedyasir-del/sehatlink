import Link from "next/link";
import { Card } from "@/components/Card";
import { getI18n } from "@/lib/i18n/server";

export default async function NotFound() {
  const { t } = await getI18n();
  return (
    <Card>
      <h1 className="text-xl font-semibold">{t.common.notFoundTitle}</h1>
      <Link href="/" className="mt-4 inline-block text-primary underline">
        {t.common.notFoundHome}
      </Link>
    </Card>
  );
}
