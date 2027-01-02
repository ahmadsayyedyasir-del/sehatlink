"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { postJson } from "@/lib/api/client";
import type { ErrorCode } from "@/lib/api/errors";
import { Alert } from "./Alert";
import { Button } from "./Button";
import { useDictionary } from "./LanguageProvider";

/** `children` are shown beside the button until it is pressed. */
export function CancelButton({ visitId, children }: { visitId: string; children?: React.ReactNode }) {
  const t = useDictionary().booking;
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ErrorCode>();

  async function cancel() {
    setBusy(true);
    setError(undefined);
    const result = await postJson(`/api/v1/appointments/${visitId}/cancel`);
    if (result.error) {
      setError(result.error);
      setBusy(false);
      setAsking(false);
    }
    router.refresh();
  }

  return (
    <div className="mt-3 flex flex-col gap-2">
      {error && <Alert>{t.errors[error]}</Alert>}
      {asking ? (
        <>
          <p>{t.cancelQuestion}</p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={cancel} disabled={busy}>
              {t.cancelYes}
            </Button>
            <Button variant="secondary" onClick={() => setAsking(false)} disabled={busy}>
              {t.cancelNo}
            </Button>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap gap-2">
          {children}
          <Button variant="secondary" onClick={() => setAsking(true)}>
            {t.cancel}
          </Button>
        </div>
      )}
    </div>
  );
}
