# Progress

Status words: Planned, In development, Implemented, Tested, Verified.

## Step 1 of 6: project foundation

| Part | Status |
| --- | --- |
| Next.js app, packages and config files | Implemented |
| Migrations 0001 and 0002 | Verified. Applied to Supabase. 62 of 62 developer tests passed on a separate PostgreSQL 16 database. |
| Database tests | Verified. `npm run test:db`: 24 of 24 passed on the Supabase project, and no test rows were left. |
| Seed script | Verified. Run twice on Supabase: 10 specialties, 6 clinics, 30 doctors (29 approved, 1 pending), 5 demo users. A booking and an approval survived a second run. |
| Urdu/English, layout, base components | Verified. One translation file per feature. Loading and error screens seen in both languages. Fonts are stored in the project, checked with outside hosts blocked. |
| Sign-up, sign-in, proxy, role pages, health check | Verified. 169 browser checks passed in both languages at 360 px and 1280 px. The health check with the database down and a session refresh after expiry were not tried. |

## Step 2 of 6: doctors and booking

| Part | Status |
| --- | --- |
| API routes: doctors, doctor, slots, book, own appointments, cancel | Verified. Status codes checked in the browser run. |
| Doctor list with filters, doctor page with 14-day picker | Verified in both languages at 360 px and 1280 px. |
| Booking with confirmation, return after sign-in, two patients on one slot | Verified. |
| Patient page and appointments with cancel | Verified. |
| Doctor's own screens | Built in Step 5, see below. |

## Step 3 of 6: emergency check and symptom checker

| Part | Status |
| --- | --- |
| Speed: fewer sequential calls on signed-in requests | Verified on a production build. Times are in `docs/DECISIONS.md`. |
| Danger-sign screen, emergency and self-harm screens | Verified in both languages at 360 px and 1280 px. |
| Text rules in Urdu, Roman Urdu and English, follow-up question | Tested with invented sentences. Not clinically reviewed, and not tried with words from real people. |
| Model download, training, evaluation | Verified. Folds: 160 of 300 first suggestion correct, Roman Urdu 30 of 100. |
| Score on sentences from real people | Not available: `data/symptom_test.csv` is empty. |
| `POST /symptom-checks`, rate limit, saving with consent | Verified. Nothing is saved without consent or for self-harm (checked in the database). |
| Symptom checker page and links | Verified. 209 browser and API checks passed. |
| Booking, cancelling, roles, sign-out, session refresh after expiry | Verified again after the speed change, 11 checks. |
| Wider rules and second safety layer | Tested. Rounds 4 and 6: danger 67 of 70, self-harm 18 of 24, ordinary interrupted 9 of 90. AI-written sentences. Known gaps are in `docs/DECISIONS.md`. Not clinically reviewed. |

## Step 4 of 6: ranking and one journey

| Part | Status |
| --- | --- |
| Ranking by free time (60) and distance (40), with reasons | Verified. Unit tests, and page order matched the API in both languages. |
| "Where are you?": browser location or area, rounded, 30-minute cookie | Verified, including a refused permission. The browser location was simulated. |
| Symptom check carried to booking, with a leave-out box | Verified signed in and signed out then in, both languages, 360 px and 1280 px. |
| Held symptom text: 30 minutes, discard, sign-out | Verified. |
| Emergency checks never linked to booking | Verified, in the page and the API. |

## Step 5 of 6: intake, doctor pages, patient note

| Part | Status |
| --- | --- |
| Intake form, summary, safety on every text answer | Verified in both languages at 360 px and 1280 px. Short answers such as "no" and "koi nahi" now save, see `docs/DECISIONS.md`. |
| Doctor's list and visit record through `open_visit_record` | Verified. One log row for each view, no prefetch. |
| Note, follow-up date, mark completed, patient reads them | Verified. |
| Another doctor and another patient are refused | Verified, page and API. |
| Held check attached from the booking page | Verified. |
| Migration 0003 | Verified. `npm run test:db`: 27 of 27. |
| `npm run demo:reset` | Tested without `--confirm`. Removing has not been run. |

## Step 6 of 6: short answers, admin approval, ratings

| Part | Status |
| --- | --- |
| Short intake answers | Verified. Unit tests for rounds 8 and 9, and "no", "koi nahi", "nahi" saved in the browser. Rounds 4, 6 and 9: danger 67 of 70, self-harm 18 of 24, ordinary 9 of 90, short answers 3 of 70 before the word rule. |
| Admin page and API | Verified in both languages at 360 px and 1280 px. Other roles and signed-out visitors are refused. |
| Invented licence numbers from the seed | Verified. 30 doctors, no status or booking changed. |
| Ratings: stars, average, ranking 50/30/20 | Verified by keyboard in both languages at 360 px and 1280 px. Accessible names checked in the browser's accessibility tree. Not tried with a real screen reader. |
| Migration 0004 | Verified. `npm run test:db`: 37 of 37. |
| `demo:reset` with ratings | Tested without `--confirm`. That deleting a visit removes its rating and corrects the average is in the database tests. Removing with `--confirm` has not been run. |


## 2 January 2027: symptom model, small fixes, full check

| Part | Status |
| --- | --- |
| Classifier with letter pieces, 826 training sentences | Verified. Holdout: 84 of 100 first, 96 within three, Roman Urdu 56 of 70. Folds: 654 of 826. AI-written sentences, not clinically reviewed. |
| Second safety layer, retrained | Tested. Danger 67 of 70, self-harm 18 of 24, ordinary 12 of 90, typed complaints 27 of 94 asked. |
| Doctor no longer approved: name without a link on visit cards | Verified in both languages at 360 px and 1280 px, upcoming and past. |
| Full journey on the production build | Verified. 21 steps in Urdu and English at 360 px and 1280 px, 84 of 84 passed. One earlier run stalled at the access step and did not repeat. Test data removed. |
| `npm run test:db` | Verified: 37 of 37 |


## 2 January 2027: last fixes before the demo

| Part | Status |
| --- | --- |
| Safety question before the result, or as a card above it | Verified in both languages at 360 px and 1280 px, by keyboard. Not clinically reviewed. |
| Old fracture and lost voice rules | Tested. A break without a word that says it is old gives an alert. |
| Time limit on database calls | Verified with calls that never answer: doctor list, sign-in, appointments, booking, admin page. |
| Admin: approved doctors closed | Verified in both languages at 360 px and 1280 px. |
| Urdu day parts instead of AM and PM | Verified. |
| Unit tests, `npm run test:db` | Verified: 1051 of 1051, 37 of 37. |

## 2 January 2027: Step 8, change the time, reminders, health record

| Part | Status |
| --- | --- |
| Change the time of a visit | Verified in both languages at 360 px and 1280 px, by keyboard, including a time taken or passed in between. |
| Reminders on the patient page | Verified in both languages and both widths. No email or SMS. |
| Health record and deleting a saved check | Verified in both languages and both widths. |
| Doctor page after moving the time grid out | Verified: same HTML as before, and booking works. |
| Unit tests | Verified: 1092 of 1092. |
| `npm run test:db` | Verified: 43 of 43. Row counts the same before and after. |

## 2 January 2027: Step 9, automatic checks, API file, coverage

| Part | Status |
| --- | --- |
| GitHub Actions workflow | Implemented. Not run on GitHub. Its five commands passed in a clean copy on Windows without `.env.local`. |
| `docs/openapi.json` and its test | Tested: paths, methods and error codes match the routes. |
| `npm run test:coverage` | Verified. `lib/` lines 68.3 percent, below the 80 percent of the proposal. |
| Unit tests | Verified: 1096 of 1096. |
