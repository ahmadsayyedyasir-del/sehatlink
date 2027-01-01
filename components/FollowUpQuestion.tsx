"use client";

import type { FollowUpAnswer } from "@/lib/triage/emergency";
import type { SignId } from "@/lib/triage/signs";
import { Alert } from "./Alert";
import { Button } from "./Button";
import { Card } from "./Card";
import { useDictionary } from "./LanguageProvider";
import { NotReviewed } from "./NotReviewed";

export function FollowUpQuestion({
  signs,
  busy,
  failure,
  onAnswer,
}: {
  signs: SignId[];
  busy: boolean;
  failure?: "invalid" | "tooMany" | "failed";
  onAnswer: (answer: FollowUpAnswer) => void;
}) {
  const t = useDictionary().symptoms;
  return (
    <Card>
      <h1 className="text-2xl font-semibold">{t.followUpTitle}</h1>
      {signs.length === 0 ? (
        <p className="mt-2 font-medium">{t.generalQuestion}</p>
      ) : (
        <>
          <p className="mt-2">{t.followUpText}</p>
          <ul className="mt-2 list-disc ps-6 font-medium">
            {signs.map((id) => (
              <li key={id}>{t.signs[id]}</li>
            ))}
          </ul>
        </>
      )}
      {failure && (
        <div className="mt-4">
          <Alert>{t.errors[failure]}</Alert>
        </div>
      )}
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Button disabled={busy} onClick={() => onAnswer("yes")}>
          {t.yes}
        </Button>
        <Button disabled={busy} variant="secondary" onClick={() => onAnswer("no")}>
          {t.no}
        </Button>
        <Button disabled={busy} variant="secondary" onClick={() => onAnswer("not_sure")}>
          {t.notSure}
        </Button>
      </div>
      <NotReviewed />
    </Card>
  );
}
