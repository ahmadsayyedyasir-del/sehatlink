"use client";

import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { useDictionary } from "@/components/LanguageProvider";

// The error itself is not shown or logged: it can hold details a user must not see.
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  const t = useDictionary().common;
  return (
    <Card role="alert">
      <h1 className="text-xl font-semibold text-danger">{t.errorTitle}</h1>
      <Button onClick={() => retry()} className="mt-4">
        {t.errorRetry}
      </Button>
    </Card>
  );
}
