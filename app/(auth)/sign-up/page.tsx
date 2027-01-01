import { redirect } from "next/navigation";
import { AuthPage } from "@/components/AuthPage";
import { getCurrentUser } from "@/lib/auth/current-user";
import { homePath, safeReturnPath } from "@/lib/auth/paths";
import { getI18n } from "@/lib/i18n/server";

export default async function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  const next = safeReturnPath((await searchParams).next);
  const user = await getCurrentUser();
  if (user) redirect(next ?? homePath(user.role));
  const { t } = await getI18n();
  return <AuthPage mode="signUp" next={next} t={t.auth} />;
}
