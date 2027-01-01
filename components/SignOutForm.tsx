"use client";

import { signOut } from "@/lib/auth/actions";
import { dropHeldCheck } from "@/lib/triage/held-storage";
import { Button } from "./Button";

/** Signing out also forgets a symptom text held in this tab. */
export function SignOutForm({ label }: { label: string }) {
  return (
    <form action={signOut} onSubmit={dropHeldCheck}>
      <Button type="submit" variant="secondary">
        {label}
      </Button>
    </form>
  );
}
