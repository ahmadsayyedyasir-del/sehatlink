"use client";

import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { postJson } from "@/lib/api/client";
import type { CheckResult } from "@/lib/triage/check";
import { holdable, parseHeld } from "@/lib/triage/held";
import { dropHeldCheck, heldRaw } from "@/lib/triage/held-storage";
import { Alert } from "./Alert";
import { Button } from "./Button";
import { EmergencyAdvice } from "./EmergencyAdvice";
import { useDictionary } from "./LanguageProvider";
import { SupportMessage } from "./SupportMessage";

const noChanges = () => () => {};

/** On the confirm step: a check made while signed out can be saved and attached to this booking. */
export function AttachHeldCheck({ onAttached }: { onAttached: (checkId: string) => void }) {
  const t = useDictionary().symptoms;
  const router = useRouter();
  const raw = useSyncExternalStore(noChanges, heldRaw, () => null);
  const [result, setResult] = useState<CheckResult>();
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  // heldRaw has already applied the time limit.
  const held = parseHeld(raw);

  async function save() {
    if (!held) return;
    setBusy(true);
    setFailed(false);
    const response = await postJson<CheckResult>("/api/v1/symptom-checks", {
      text: held.text,
      ageYears: held.age === "" ? undefined : Number(held.age),
      sex: held.sex || undefined,
      answer: held.answer,
      consent: true,
    });
    setBusy(false);
    if (!response.data) return setFailed(true);
    dropHeldCheck();
    setResult(response.data);
    if (holdable(response.data) && response.data.checkId) onAttached(response.data.checkId);
  }

  if (result?.kind === "crisis" || result?.kind === "emergency") {
    return <EmergencyAdvice crisis={result.kind === "crisis"} onRestart={() => router.push("/symptom-check")} />;
  }
  if (result?.support) return <SupportMessage />;
  if (!held || result) return null;
  return (
    <div className="rounded-lg border-2 border-primary p-3">
      <p className="font-semibold">{t.heldTitle}</p>
      <p dir="auto" className="mt-1 break-words text-muted">
        {held.text}
      </p>
      {failed && (
        <div className="mt-2">
          <Alert>{t.errors.failed}</Alert>
        </div>
      )}
      <Button variant="secondary" className="mt-2" onClick={save} disabled={busy}>
        {busy ? t.checking : t.attachHeld}
      </Button>
    </div>
  );
}
