"use client";

import { useDictionary } from "@/components/LanguageProvider";

// The error itself is not shown or logged: it can hold details a user must not see.
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  const t = useDictionary();
  return (
    <div role="alert" className="rounded-xl border border-line bg-white p-6">
      <h1 className="text-xl font-semibold text-danger">{t.errorTitle}</h1>
      <button type="button" onClick={() => retry()} className="mt-4 min-h-11 rounded-lg bg-primary px-4 text-white">
        {t.errorRetry}
      </button>
    </div>
  );
}
