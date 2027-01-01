"use client";

import { useActionState } from "react";
import { signIn, signUp, type FormState } from "@/lib/auth/actions";
import { Alert } from "./Alert";
import { Button } from "./Button";
import { Input } from "./Input";
import { useDictionary } from "./LanguageProvider";

export function AuthForm({ mode, next }: { mode: "signIn" | "signUp"; next: string | null }) {
  const t = useDictionary().auth;
  const isSignUp = mode === "signUp";
  const [state, action, pending] = useActionState<FormState, FormData>(isSignUp ? signUp : signIn, {});
  const message = (field: "fullName" | "email" | "password") => {
    const error = state.errors?.[field];
    return error && t.errors[error];
  };

  return (
    // noValidate: our own messages follow the chosen language, the browser's do not.
    <form action={action} noValidate className="mt-4 flex flex-col gap-4">
      {state.formError && <Alert>{t.errors[state.formError]}</Alert>}
      {next && <input type="hidden" name="next" value={next} />}
      {isSignUp && (
        <Input
          label={t.fullName}
          name="fullName"
          autoComplete="name"
          defaultValue={state.values?.fullName}
          error={message("fullName")}
        />
      )}
      <Input
        label={t.email}
        name="email"
        type="email"
        dir="ltr"
        autoComplete="email"
        defaultValue={state.values?.email}
        error={message("email")}
      />
      <Input
        label={t.password}
        name="password"
        type="password"
        dir="ltr"
        autoComplete={isSignUp ? "new-password" : "current-password"}
        hint={isSignUp ? t.passwordHint : undefined}
        error={message("password")}
      />
      <Button type="submit" disabled={pending}>
        {isSignUp ? t.signUpButton : t.signInButton}
      </Button>
    </form>
  );
}
