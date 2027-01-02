"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { postJson } from "@/lib/api/client";
import type { CheckInput, CheckResult } from "@/lib/triage/check";
import type { FollowUpAnswer } from "@/lib/triage/emergency";
import { holdable, parseHeld } from "@/lib/triage/held";
import { dropHeldCheck, heldRaw, holdCheck } from "@/lib/triage/held-storage";
import { CautionQuestion } from "./CautionQuestion";
import { DangerSigns } from "./DangerSigns";
import { EmergencyAdvice } from "./EmergencyAdvice";
import { FollowUpQuestion } from "./FollowUpQuestion";
import { HeldCheck } from "./HeldCheck";
import { useDictionary } from "./LanguageProvider";
import { SymptomForm, type FormValues } from "./SymptomForm";
import { SupportMessage } from "./SupportMessage";
import { SymptomResult, type SpecialtyName } from "./SymptomResult";

const emptyForm: FormValues = { text: "", age: "", sex: "", consent: false };

type Failure = "invalid" | "tooMany" | "failed";

// Session storage has no events of its own, and this page is the only writer.
const noChanges = () => () => {};

/** Danger signs first, then the text, then the result. All steps stay on one address. */
export function SymptomChecker({
  specialties,
  canSave,
  signedIn,
}: {
  specialties: SpecialtyName[];
  canSave: boolean;
  signedIn: boolean;
}) {
  const t = useDictionary().symptoms;
  const [step, setStep] = useState<"danger" | "emergency" | "form">("danger");
  const [values, setValues] = useState(emptyForm);
  const [result, setResult] = useState<CheckResult>();
  const [failure, setFailure] = useState<Failure>();
  const [busy, setBusy] = useState(false);
  // The result whose question was answered "no". A new result asks again.
  const [answeredNo, setAnsweredNo] = useState<CheckResult>();
  const resultRef = useRef<HTMLDivElement>(null);
  const raw = useSyncExternalStore(noChanges, heldRaw, () => null);
  const [discarded, setDiscarded] = useState(false);
  // heldRaw has already applied the time limit.
  const held = canSave && !discarded ? parseHeld(raw) : null;

  function dismissQuestion() {
    setAnsweredNo(result);
    // The buttons are gone, so the keyboard continues from the result.
    resultRef.current?.focus();
  }

  function discard() {
    dropHeldCheck();
    setDiscarded(true);
  }

  function restart() {
    discard();
    setStep("danger");
    setValues(emptyForm);
    setResult(undefined);
    setFailure(undefined);
  }

  async function send(answer?: FollowUpAnswer, form: FormValues = values) {
    setBusy(true);
    setFailure(undefined);
    const input: CheckInput = {
      text: form.text,
      ageYears: form.age === "" ? undefined : Number(form.age),
      sex: form.sex || undefined,
      consent: canSave && form.consent,
      answer,
    };
    const response = await postJson<CheckResult>("/api/v1/symptom-checks", input);
    setBusy(false);
    if (response.data) {
      // A new result replaces anything held. Only a signed-out visitor's check is held.
      discard();
      if (!signedIn && holdable(response.data)) {
        holdCheck({ text: form.text, age: form.age, sex: form.sex, answer });
      }
      return setResult(response.data);
    }
    setFailure(
      response.error === "INVALID_INPUT" ? "invalid" : response.error === "TOO_MANY_REQUESTS" ? "tooMany" : "failed",
    );
  }

  function saveHeld() {
    if (!held) return;
    const form: FormValues = { text: held.text, age: held.age, sex: held.sex, consent: true };
    setValues(form);
    void send(held.answer, form);
  }
  if (step === "emergency") return <EmergencyAdvice onRestart={restart} />;
  if (result?.kind === "crisis") return <EmergencyAdvice crisis onRestart={restart} />;
  if (result) {
    return (
      <>
        {result.support && <SupportMessage />}
        {result.kind === "emergency" ? (
          <EmergencyAdvice onRestart={restart} />
        ) : result.followUp ? (
          <FollowUpQuestion signs={result.followUp.signs} busy={busy} failure={failure} onAnswer={send} />
        ) : (
          <>
            {result.caution && answeredNo !== result && (
              <CautionQuestion busy={busy} failure={failure} onAnswer={send} onNo={dismissQuestion} />
            )}
            <div ref={resultRef} tabIndex={-1}>
              <SymptomResult
                result={result}
                specialties={specialties}
                onRestart={restart}
                offerSignIn={!signedIn && holdable(result)}
              />
            </div>
          </>
        )}
      </>
    );
  }
  if (step === "danger") {
    return (
      <>
        {held && (
          <HeldCheck
            text={held.text}
            busy={busy}
            failure={failure && t.errors[failure]}
            onSave={saveHeld}
            onDiscard={discard}
          />
        )}
        <DangerSigns onEmergency={() => setStep("emergency")} onNone={() => setStep("form")} />
      </>
    );
  }
  return (
    <SymptomForm
      values={values}
      onChange={setValues}
      onSubmit={() => send()}
      canSave={canSave}
      busy={busy}
      failure={failure}
    />
  );
}
