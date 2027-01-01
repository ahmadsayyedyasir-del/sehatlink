import { getI18n } from "@/lib/i18n/server";

export default async function HomePage() {
  const { t } = await getI18n();
  return (
    <section className="rounded-xl border border-line bg-white p-6">
      <h1 className="text-2xl font-semibold">{t.appName}</h1>
      <p className="mt-2">{t.homeTagline}</p>
      <p className="mt-4 text-muted">{t.guidanceNotice}</p>
    </section>
  );
}
