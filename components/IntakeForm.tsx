"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { sendJson } from "@/lib/api/client";
import { ANSWER_MAX, choices, type Answers, type Question } from "@/lib/intake/questions";
import type { IntakeSafety } from "@/lib/intake/safety";
import type { FollowUpAnswer } from "@/lib/triage/emergency";
import { Alert } from "./Alert";
import { Button, buttonClass } from "./Button";
import { Card } from "./Card";
import { EmergencyAdvice } from "./EmergencyAdvice";
import { FollowUpQuestion } from "./FollowUpQuestion";
import { useDictionary } from "./LanguageProvider";
import { Select } from "./Select";
import { SupportMessage } from "./SupportMessage";

function TextAnswer(props: React.ComponentProps<"textarea"> & { label: string; hint?: string }) {
  const id = useId();
  const { label, hint, ...rest } = props;
  return (
    <div>
      <label htmlFor={id} className="block font-medium">
        {label}
      </label>
      <textarea
        id={id}
        dir="auto"
        rows={2}
        maxLength={ANSWER_MAX}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2"
        {...rest}
      />
      {hint && (
        <p id={`${id}-hint`} className="text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

export function IntakeForm({
  visitId,
  questions,
  initial,
}: {
  visitId: string;
  questions: Question[];
  initial: Answers;
}) {
  const t = useDictionary();
  const [answers, setAnswers] = useState<Record<string, string>>(initial as Record<string, string>);
  const [result, setResult] = useState<IntakeSafety>();
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  async function send(followUp?: FollowUpAnswer) {
    setBusy(true);
    setFailed(false);
    const response = await sendJson<IntakeSafety>("PUT", `/api/v1/appointments/${visitId}/intake`, {
      answers,
      followUp,
    });
    setBusy(false);
    if (response.data) setResult(response.data);
    else setFailed(true);
  }

  const set = (id: string, value: string) => {
    setAnswers((current) => ({ ...current, [id]: value }));
    setResult(undefined);
  };

  const back = () => setResult(undefined);
  if (result?.crisis) return <EmergencyAdvice crisis onRestart={back} />;
  if (result?.emergency) {
    return (
      <>
        {result.support && <SupportMessage />}
        <EmergencyAdvice onRestart={back} />
      </>
    );
  }
  if (result?.followUp) {
    return (
      <>
        {result.support && <SupportMessage />}
        <FollowUpQuestion signs={result.followUp} busy={busy} failure={failed ? "failed" : undefined} onAnswer={send} />
      </>
    );
  }

  return (
    <>
      {result?.support && (
        <>
          <SupportMessage />
          <div className="mb-4">
            <Alert>{t.intake.notSaved}</Alert>
          </div>
        </>
      )}
      <Card>
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            void send();
          }}
        >
          {questions.map(({ id, type }) => {
            const label = t.intake.questions[id];
            const value = answers[id] ?? "";
            if (type === "text") {
              return (
                <TextAnswer
                  key={id}
                  label={label}
                  value={value}
                  required={id === "complaint"}
                  hint={id === "complaint" ? undefined : t.intake.optional}
                  onChange={(event) => set(id, event.target.value)}
                />
              );
            }
            const names: Record<string, string> =
              type === "yesNo" ? { yes: t.symptoms.yes, no: t.symptoms.no } : t.intake[type];
            return (
              <Select
                key={id}
                label={label}
                value={value}
                onChange={(event) => set(id, event.target.value)}
                options={[
                  { value: "", label: t.intake.choose },
                  ...choices[type].map((choice) => ({ value: choice, label: names[choice] })),
                ]}
              />
            );
          })}
          {failed && <Alert>{t.intake.failed}</Alert>}
          {result?.save && <Alert tone="success">{t.intake.saved}</Alert>}
          <Button type="submit" disabled={busy}>
            {busy ? t.intake.saving : t.intake.save}
          </Button>
          <Link href="/patient/appointments" className={buttonClass("secondary")}>
            {t.intake.back}
          </Link>
        </form>
      </Card>
    </>
  );
}
