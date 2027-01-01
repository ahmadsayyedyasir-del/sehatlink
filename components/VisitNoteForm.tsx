"use client";

import { useId, useState } from "react";
import { postJson, sendJson } from "@/lib/api/client";
import type { ErrorCode } from "@/lib/api/errors";
import { Alert } from "./Alert";
import { Button } from "./Button";
import { Card } from "./Card";
import { Input } from "./Input";
import { useDictionary } from "./LanguageProvider";

/**
 * Keeps its own state after saving. Reloading the page would open the record again, and
 * each opening is logged.
 */
export function VisitNoteForm({
  visitId,
  note: saved,
  followUpDate,
  status,
}: {
  visitId: string;
  note: string;
  followUpDate: string;
  status: string;
}) {
  const t = useDictionary();
  const r = t.record;
  const id = useId();
  const [note, setNote] = useState(saved);
  const [date, setDate] = useState(followUpDate);
  const [completed, setCompleted] = useState(status === "completed");
  const [noteSaved, setNoteSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ErrorCode>();
  const path = `/api/v1/appointments/${visitId}`;

  async function run(action: () => Promise<{ error?: ErrorCode }>, done: () => void) {
    setBusy(true);
    setError(undefined);
    setNoteSaved(false);
    const result = await action();
    setBusy(false);
    if (result.error) setError(result.error);
    else done();
  }

  return (
    <Card className="mt-4">
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          void run(
            () => sendJson("PUT", `${path}/notes`, { note, followUpDate: date }),
            () => setNoteSaved(true),
          );
        }}
      >
        <div>
          <label htmlFor={id} className="block text-lg font-semibold">
            {r.note}
          </label>
          <textarea
            id={id}
            dir="auto"
            rows={4}
            required
            maxLength={4000}
            value={note}
            onChange={(event) => {
              setNote(event.target.value);
              setNoteSaved(false);
            }}
            aria-describedby={`${id}-hint`}
            className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2"
          />
          <p id={`${id}-hint`} className="text-muted">
            {r.noteHint}
          </p>
        </div>
        <Input label={r.followUpDate} type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        {error && <Alert>{t.booking.errors[error]}</Alert>}
        {noteSaved && <Alert tone="success">{r.noteSaved}</Alert>}
        <Button type="submit" disabled={busy}>
          {r.saveNote}
        </Button>
      </form>
      <div className="mt-4">
        {completed ? (
          <Alert tone="success">{r.completed}</Alert>
        ) : (
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => void run(() => postJson(`${path}/complete`), () => setCompleted(true))}
          >
            {r.complete}
          </Button>
        )}
      </div>
    </Card>
  );
}
