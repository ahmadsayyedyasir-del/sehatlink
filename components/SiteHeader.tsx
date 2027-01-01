import Link from "next/link";
import { signOut } from "@/lib/auth/actions";
import { getCurrentUser } from "@/lib/auth/current-user";
import { homePath } from "@/lib/auth/paths";
import { dictionaries, type Language } from "@/lib/i18n";
import { Button } from "./Button";
import { LanguageSwitch } from "./LanguageSwitch";

export async function SiteHeader({ language }: { language: Language }) {
  const t = dictionaries[language];
  // The header must render even when the sign-in service is down. Protected pages still refuse.
  const user = await getCurrentUser().catch(() => null);

  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <Link href="/" className="text-xl font-semibold text-primary">
          {t.common.appName}
        </Link>
        <LanguageSwitch current={language} />
        <div className="flex w-full flex-wrap items-center justify-end gap-3 sm:w-auto">
          <nav className="me-auto flex flex-wrap gap-x-4">
            <Link href="/symptom-check" className="inline-flex min-h-11 items-center text-primary underline">
              {t.symptoms.checkSymptoms}
            </Link>
            <Link href="/doctors" className="inline-flex min-h-11 items-center text-primary underline">
              {t.doctors.findDoctor}
            </Link>
          </nav>
          {user ? (
            <>
              <Link href={homePath(user.role)} className="min-w-0 truncate underline">
                <bdi>{user.fullName}</bdi>
              </Link>
              <form action={signOut}>
                <Button type="submit" variant="secondary">
                  {t.auth.signOut}
                </Button>
              </form>
            </>
          ) : (
            <Link href="/sign-in" className="inline-flex min-h-11 items-center text-primary underline">
              {t.auth.signInButton}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
