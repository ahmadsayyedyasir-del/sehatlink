import type { SummaryLine } from "@/lib/intake/summary";
import type { Dictionary } from "@/lib/i18n";

/** The answers as labelled lines. Patient text is shown as text. */
export function SummaryList({ lines, t }: { lines: SummaryLine[]; t: Dictionary }) {
  const show = ({ type, value }: SummaryLine) => {
    if (type === "text") return value;
    if (type === "yesNo") return value === "yes" ? t.symptoms.yes : t.symptoms.no;
    const labels: Record<string, string> = t.intake[type];
    return labels[value] ?? value;
  };
  return (
    <dl className="mt-2 flex flex-col gap-2">
      {lines.map((line) => (
        <div key={line.id}>
          <dt className="text-muted">{t.intake.questions[line.id]}</dt>
          <dd dir="auto" className="whitespace-pre-wrap break-words font-medium">
            {show(line)}
          </dd>
        </div>
      ))}
    </dl>
  );
}
