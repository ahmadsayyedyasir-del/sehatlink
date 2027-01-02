# SehatLink data

| File | What it is | Who writes it |
| --- | --- | --- |
| `symptom_examples.json` | 826 training sentences for 10 specialties: 466 Roman Urdu, 200 Urdu, 160 English | Written with AI help |
| `symptom_holdout.json` | 100 messy sentences that are only scored, never trained on: 70 Roman Urdu, 20 Urdu, 10 English | Written with AI help |
| `danger_examples.json` | Sentences for the second safety layer, in rounds. Rounds 4, 6 and 9 are only scored before the final training | Written with AI help |
| `symptom_test.csv` | Test form: 5 rows per specialty and 10 emergency rows | Filled by the team with words from real people |

## Training sentences

- Fields: `text`, `language` (`ur`, `roman`, `en`), `specialty`, `icd10_chapter`, `group`.
- Translations and near copies share a `group`, so a copy of a tested sentence is never in the training part of the folds.
- ICD-10 is given only as a chapter range, never as a disease code, because the system does not diagnose.
- Emergencies are left out on purpose. The emergency rules handle them before the classifier runs.
- **Not reviewed by a doctor yet.** Specialty and chapter labels are first drafts. Say this in the report until a review is done.

## Test form

- Write the exact words that a person used. Do not correct or translate them.
- Never write these sentences with AI, and never copy them from the other files. Otherwise the score looks better than it is.
- Never train on this file.
- No names, phone numbers or other personal details.
- For emergency rows, leave `specialty` empty and keep `is_emergency` as `true`.
- Put the text in double quotes if it contains an English comma.
- The file is UTF-8 with a byte order mark, so Excel shows Urdu correctly. The evaluation script must accept that mark and skip rows with empty text.
