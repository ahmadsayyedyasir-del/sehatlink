import Link from "next/link";
import type { Dictionary } from "@/lib/i18n";
import { AuthForm } from "./AuthForm";
import { Card } from "./Card";

export function AuthPage({
  mode,
  next,
  t,
}: {
  mode: "signIn" | "signUp";
  next: string | null;
  t: Dictionary["auth"];
}) {
  const isSignUp = mode === "signUp";
  const other = isSignUp ? "/sign-in" : "/sign-up";
  return (
    <Card className="mx-auto max-w-md">
      <h1 className="text-2xl font-semibold">{isSignUp ? t.signUpTitle : t.signInTitle}</h1>
      <AuthForm mode={mode} next={next} />
      <p className="mt-4 text-muted">
        {isSignUp ? t.haveAccount : t.noAccount}{" "}
        <Link
          href={next ? `${other}?next=${encodeURIComponent(next)}` : other}
          className="text-primary underline"
        >
          {isSignUp ? t.signInButton : t.signUpButton}
        </Link>
      </p>
    </Card>
  );
}
