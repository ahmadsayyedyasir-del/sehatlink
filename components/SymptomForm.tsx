"use client";

import { useId } from "react";
import type { Sex } from "@/lib/triage/results";
import { TEXT_MAX, TEXT_MIN } from "@/lib/validation/symptoms";
import { Alert } from "./Alert";
import { Button } from "./Button";
import { Card } from "./Card";
import { Input } from "./Input";
import { useDictionary } from "./LanguageProvider";
import { Select } from "./Select";

export type FormValues = { text: string; age: string; sex: "" | Sex; consent: boolean };

export function SymptomForm({
  values,
  onChange,
  onSubmit,
  canSave,
  busy,
  failure,
}: {
  values: FormValues;
  onChange: (values: FormValues) => void;
  onSubmit: () => void;
  canSave: boolean;
  busy: boolean;
  failure?: "invalid" | "tooMany" | "failed";
}) {
  const { symptoms: t, doctors: d } = useDictionary();
  const id = useId();
  const set = (change: Partial<FormValues>) => onChange({ ...values, ...change });

  return (
    <Card>
      <h1 className="text-2xl font-semibold">{t.formTitle}</h1>
      <form
        className="mt-4 flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <div>
          <label htmlFor={id} className="block font-medium">
            {t.textLabel}
          </label>
          <textarea
            id={id}
            dir="auto"
            rows={5}
            required
            minLength={TEXT_MIN}
            maxLength={TEXT_MAX}
            value={values.text}
            onChange={(event) => set({ text: event.target.value })}
            aria-describedby={`${id}-hint`}
            className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2"
          />
          <p id={`${id}-hint`} className="mt-1 text-muted">
            {t.textHint}
          </p>
        </div>
        <div>
          <p className="font-medium">{t.examplesTitle}</p>
          <ul className="mt-1 flex flex-col gap-2">
            {Object.values(t.examples).map((example) => (
              <li key={example}>
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full justify-start! py-2 text-start"
                  onClick={() => set({ text: example })}
                >
                  <bdi>{example}</bdi>
                </Button>
              </li>
            ))}
          </ul>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={t.age}
            type="number"
            min={0}
            max={120}
            step={1}
            inputMode="numeric"
            value={values.age}
            onChange={(event) => set({ age: event.target.value })}
          />
          <Select
            label={t.sex}
            value={values.sex}
            onChange={(event) => set({ sex: event.target.value as FormValues["sex"] })}
            options={[
              { value: "", label: t.notStated },
              { value: "female", label: d.female },
              { value: "male", label: d.male },
            ]}
          />
        </div>
        {canSave ? (
          <label className="flex min-h-11 items-center gap-3">
            <input
              type="checkbox"
              checked={values.consent}
              onChange={(event) => set({ consent: event.target.checked })}
              className="size-5 shrink-0 accent-primary"
            />
            <span>{t.consent}</span>
          </label>
        ) : (
          <p className="text-muted">{t.notSaved}</p>
        )}
        {failure && <Alert>{t.errors[failure]}</Alert>}
        <Button type="submit" disabled={busy}>
          {busy ? t.checking : t.submit}
        </Button>
      </form>
    </Card>
  );
}
