import { redirect } from "next/navigation";
import { AuthPage } from "@/components/AuthPage";
import { getCurrentUser } from "@/lib/auth/current-user";
import { homePath, safeReturnPath } from "@/lib/auth/paths";
import { getI18n } from "@/lib/i18n/server";

export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  const next = safeReturnPath((await searchParams).next);
  const user = await getCurrentUser();
  if (user) redirect(next ?? homePath(user.role));
  const { t } = await getI18n();
  return <AuthPage mode="signIn" next={next} t={t.auth} />;
}
