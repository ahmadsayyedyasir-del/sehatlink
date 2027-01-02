"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { sendJson } from "@/lib/api/client";
import type { ErrorCode } from "@/lib/api/errors";
import { Alert } from "./Alert";
import { Button } from "./Button";
import { useDictionary } from "./LanguageProvider";

export function DeleteCheckButton({ checkId }: { checkId: string }) {
  const dictionary = useDictionary();
  const t = dictionary.history;
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ErrorCode>();

  async function remove() {
    setBusy(true);
    setError(undefined);
    const result = await sendJson("DELETE", `/api/v1/symptom-checks/${checkId}`);
    if (result.error) {
      setError(result.error);
      setBusy(false);
      setAsking(false);
    }
    router.refresh();
  }

  return (
    <div className="mt-3 flex flex-col gap-2">
      {error && <Alert>{dictionary.booking.errors[error]}</Alert>}
      {asking ? (
        <>
          <p>{t.deleteQuestion}</p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={remove} disabled={busy}>
              {t.deleteYes}
            </Button>
            <Button variant="secondary" onClick={() => setAsking(false)} disabled={busy}>
              {t.deleteNo}
            </Button>
          </div>
        </>
      ) : (
        <Button variant="secondary" className="self-start" onClick={() => setAsking(true)}>
          {t.delete}
        </Button>
      )}
    </div>
  );
}
