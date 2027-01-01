"use client";

import { useState } from "react";
import { postJson } from "@/lib/api/client";
import type { CheckInput, CheckResult } from "@/lib/triage/check";
import type { FollowUpAnswer } from "@/lib/triage/emergency";
import { DangerSigns } from "./DangerSigns";
import { EmergencyAdvice } from "./EmergencyAdvice";
import { FollowUpQuestion } from "./FollowUpQuestion";
import { SymptomForm, type FormValues } from "./SymptomForm";
import { SupportMessage } from "./SupportMessage";
import { SymptomResult, type SpecialtyName } from "./SymptomResult";

const emptyForm: FormValues = { text: "", age: "", sex: "", consent: false };

type Failure = "invalid" | "tooMany" | "failed";

/** Danger signs first, then the text, then the result. All steps stay on one address. */
export function SymptomChecker({ specialties, canSave }: { specialties: SpecialtyName[]; canSave: boolean }) {
  const [step, setStep] = useState<"danger" | "emergency" | "form">("danger");
  const [values, setValues] = useState(emptyForm);
  const [result, setResult] = useState<CheckResult>();
  const [failure, setFailure] = useState<Failure>();
  const [busy, setBusy] = useState(false);

  function restart() {
    setStep("danger");
    setValues(emptyForm);
    setResult(undefined);
    setFailure(undefined);
  }

  async function send(answer?: FollowUpAnswer) {
    setBusy(true);
    setFailure(undefined);
    const input: CheckInput = {
      text: values.text,
      ageYears: values.age === "" ? undefined : Number(values.age),
      sex: values.sex || undefined,
      consent: canSave && values.consent,
      answer,
    };
    const response = await postJson<CheckResult>("/api/v1/symptom-checks", input);
    setBusy(false);
    if (response.data) return setResult(response.data);
    setFailure(
      response.error === "INVALID_INPUT" ? "invalid" : response.error === "TOO_MANY_REQUESTS" ? "tooMany" : "failed",
    );
  }

  if (step === "danger") {
    return <DangerSigns onEmergency={() => setStep("emergency")} onNone={() => setStep("form")} />;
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
          <SymptomResult result={result} specialties={specialties} onRestart={restart} />
        )}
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
