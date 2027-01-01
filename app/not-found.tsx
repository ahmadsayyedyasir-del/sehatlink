import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";

export default async function NotFound() {
  const { t } = await getI18n();
  return (
    <div className="rounded-xl border border-line bg-white p-6">
      <h1 className="text-xl font-semibold">{t.notFoundTitle}</h1>
      <Link href="/" className="mt-4 inline-block text-primary underline">
        {t.notFoundHome}
      </Link>
    </div>
  );
}
