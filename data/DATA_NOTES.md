# SehatLink data

| File | What it is | Who writes it |
| --- | --- | --- |
| `symptom_examples.json` | 300 training sentences: 10 specialties, each with 12 Urdu, 10 Roman Urdu and 8 English | Written with AI help |
| `symptom_test.csv` | Test form: 5 rows per specialty and 10 emergency rows | Filled by the team with words from real people |

## Training sentences

- Fields: `text`, `language` (`ur`, `roman`, `en`), `specialty`, `icd10_chapter`.
- ICD-10 is given only as a chapter range, never as a disease code, because the system does not diagnose.
- Emergencies are left out on purpose. The emergency rules handle them before the classifier runs.
- **Not reviewed by a doctor yet.** Specialty and chapter labels are first drafts. Say this in the report until a review is done.

## Test form

- Write the exact words that a person used. Do not correct or translate them.
- Never write these sentences with AI, and never copy them from `symptom_examples.json`. Otherwise the score looks better than it is.
- Never train on this file.
- No names, phone numbers or other personal details.
- For emergency rows, leave `specialty` empty and keep `is_emergency` as `true`.
- Put the text in double quotes if it contains an English comma.
- The file is UTF-8 with a byte order mark, so Excel shows Urdu correctly. The evaluation script must accept that mark and skip rows with empty text.
