"use client";

import { useId } from "react";
import type { FollowUpAnswer } from "@/lib/triage/emergency";
import { Alert } from "./Alert";
import { Button } from "./Button";
import { Card } from "./Card";
import { useDictionary } from "./LanguageProvider";

/** The general safety question above a result. The result stays readable while it is open. */
export function CautionQuestion({
  busy,
  failure,
  onAnswer,
  onNo,
}: {
  busy: boolean;
  failure?: "invalid" | "tooMany" | "failed";
  onAnswer: (answer: FollowUpAnswer) => void;
  onNo: () => void;
}) {
  const t = useDictionary().symptoms;
  const id = useId();
  return (
    <Card className="mb-4 border-2 border-soon">
      <section aria-labelledby={id}>
        <h2 id={id} className="text-lg font-semibold text-soon">
          {t.generalQuestion}
        </h2>
        {failure && (
          <div className="mt-4">
            <Alert>{t.errors[failure]}</Alert>
          </div>
        )}
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <Button disabled={busy} onClick={() => onAnswer("yes")}>
            {t.yes}
          </Button>
          <Button disabled={busy} variant="secondary" onClick={onNo}>
            {t.no}
          </Button>
          <Button disabled={busy} variant="secondary" onClick={() => onAnswer("not_sure")}>
            {t.notSure}
          </Button>
        </div>
      </section>
    </Card>
  );
}
