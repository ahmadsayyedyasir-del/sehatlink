import { dictionaries, LANGUAGE_COOKIE, languages, type Language } from "@/lib/i18n";
import { setLanguage } from "@/lib/i18n/actions";

export function LanguageSwitch({ current }: { current: Language }) {
  return (
    <form
      action={setLanguage}
      role="group"
      aria-label={dictionaries[current].common.languageSwitchLabel}
      className="flex gap-2"
    >
      {languages.map((language) => (
        <button
          key={language}
          type="submit"
          name={LANGUAGE_COOKIE}
          value={language}
          lang={language}
          aria-pressed={language === current}
          className="min-h-11 rounded-lg border border-line px-4 aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-white"
        >
          {dictionaries[language].common.languageName}
        </button>
      ))}
    </form>
  );
}
