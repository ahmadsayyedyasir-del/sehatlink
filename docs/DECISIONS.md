# Decisions

## 1 January 2027: project foundation

- `cacheComponents` is off. All data is per user (CLAUDE.md section 5). The Next.js scaffold turns it on by default, so it is set to `false` explicitly.
- `turbopack.root` is the project folder, because `D:\node_modules` exists above it.
- Tailwind runs through `@tailwindcss/postcss`. The installed Next.js docs default to `@tailwindcss/turbopack` and support both.
- TypeScript stays on 6.0 and ESLint on 9. The Next.js lint packages do not accept TypeScript 7 or ESLint 10. ESLint 9 is marked deprecated by npm.
- No Supabase CLI. The developer runs the SQL files in the Supabase SQL Editor.
- Business data is written through `/api/v1`. Sign-up, sign-in and sign-out may be server actions.
- In this version only the patient can cancel an appointment.
- No doctor self-registration. Doctor accounts come from the seed script.
- Default language is English.
- Email confirmation is turned off for the demo.
- Admin cannot read appointments, symptom text, intake or notes.

## 1 January 2027: corrections before the SQL reaches Supabase

Migrations 0001 and 0002 were edited directly, because neither had been applied to Supabase.

| Decision | Reason |
| --- | --- |
| `symptom_checks.kind` replaces `is_emergency` | A yes/no value cannot tell a suggestion from an unclear or unsupported message. |
| Crisis (self-harm) checks are never stored | It is the most sensitive text, and the fixed support message needs no record. |
| `matched_rules` and `consented_at` are stored | They show why an alert fired and when the patient agreed to saving. |
| Only the server inserts symptom checks | A patient could otherwise forge a system result. |
| A patient may delete a check that no live or past visit uses | The patient controls their own text, without removing what a doctor relies on. |
| `gender` is public; a filter on it and on fee is added to the doctor list | Patients choose a doctor by these. |
| `licence_no`, `approved_by`, `approved_at` are private and the last two are set by a trigger | Approval can be traced, and cannot be typed in by the admin. |
| No stored intake summary | It is built from the answers, so it cannot disagree with them or be forged. |
| Danger-sign questions come before free text | An alert must not depend on how well the text rules read a sentence. |
| Intake is a form, not a chat | Less to build before the demo. |
| Node.js 22.12 or newer | Vitest requires it. |
| Ranking works only inside the chosen specialty | A higher score must never move a patient to the wrong kind of doctor. |
| No new features after Sunday 3 January, 2 pm | Time to test before Monday. |

## 1 January 2027: language

- The language switch is a server action that sets the `lang` cookie. It writes no business data.
- Every page is rendered on demand, because the layout reads the cookie.
- Fonts were first loaded through `next/font/google`. That was replaced, see the next section.

## 1 January 2027: sign-in

- Sign-in, sign-up and sign-out are server actions. Sign-out ends the session on that device only.
- A wrong email and a wrong password give the same message. Sign-up does say when an email is already used.
- The 8 character password minimum is checked by our server. Supabase keeps its own minimum for direct calls.
- `GET /api/v1/health` answers 500 with `DATABASE_UNAVAILABLE` when the database does not answer.

## 1 January 2027: doctors and booking

- `GET /doctors` takes an `area` parameter (CLAUDE.md version 6). It ignores `lat` and `lng` until the ranking score exists.
- Doctors are sorted by their next free slot. Doctors with none come last, by name.
- Area and city names are stored in English and translated in `lib/i18n/doctors.ts`. A new area needs a line there and in `lib/doctors/values.ts`.
- A booked visit whose time has passed shows under Past as "Awaiting update".
- `SLOT_TAKEN`, `TIME_OVERLAP`, `SLOT_IN_PAST` and `NOT_CANCELLABLE` answer 409.
- The write routes rely on the session cookie being `SameSite=Lax`, so another site cannot send it with a POST.

## 1 January 2027: fonts are stored in the project

- Inter and Noto Nastaliq Urdu are woff2 files in `app/fonts/`, loaded with `next/font/local`. Their SIL Open Font License files are beside them.
- Reason: on a developer machine `npm run dev` could not reach `fonts.gstatic.com`. Every font request failed and the first page took 25.8 seconds. The demo must not depend on Google.
- The files are the `latin` (Inter) and `arabic` (Nastaliq) subsets from the Fontsource packages, downloaded once. The packages are not dependencies.
- A Latin letter outside the `latin` subset shows in a system font.

## 1 January 2027: speed

Measured on a production build. One round trip to Supabase is about 0.25 s, and a new connection costs 0.5 to 1.7 s. Network spikes of several seconds happen and are not in our code.

- `proxy.ts` uses `getClaims()`, which checks the ES256 token locally, so a signed-in request waits for the auth server once instead of twice.
- `getCurrentUser()` still asks the auth server, but reads the profile at the same time.
- The specialty list is kept in memory for 10 minutes. A new seed can take that long to show.
- Not done: keeping connections open between clicks. It needs a new dependency (`undici`) or a background ping.

| Signed-in page, typical | Before | After |
| --- | --- | --- |
| `/` | 1.2 s | 0.3 to 0.7 s |
| `/doctors` | 0.75 to 1.2 s | 0.35 to 1.0 s |
| `/patient/appointments` | 1.0 to 1.2 s | 0.5 to 1.2 s |
| `/doctors` after 15 s idle | 2.2 to 4.7 s | 0.8 to 1.9 s (one run with bad network: 8 to 10 s) |

## 1 January 2027: symptom checker

- The tick list runs in the browser. Nothing from it is sent or saved.
- The text rules are word lists with a distance limit, in `lib/triage/rules.ts`. They do not look for negations, so "no chest pain" still alerts.
- Exertional complaints (breathless on stairs, heaviness or burning in the chest) ask the follow-up question instead of alerting. 16 of the 300 training sentences do so, and none alerts.
- Self-harm is checked before every other rule, and its message replaces the emergency one.
- The emergency answer does not depend on the model or the database. The model is loaded only for a text that passes the rules.
- `kind` is `unclear` while a follow-up question is open.
- The ICD-10 chapter is fixed for each specialty: the most common body-system chapter in its training sentences, and R00-R99 for General Physician and Pediatrics. A per-sentence guess could show a patient "Neoplasms".
- `sex` male removes Gynecology from the suggestions. It is not stored, because `symptom_checks` has no column for it.
- "Unsupported" is a short word list in `lib/triage/unsupported.ts`.
- The rate limit of 20 checks in 10 minutes is kept in memory. A restart clears it. It reads `x-forwarded-for`, which a caller can fake when no proxy is in front. It also counts alerts, so its message shows the emergency numbers.
- The consent box is shown only to a signed-in patient, because nobody else's text can be saved.

## 1 January 2027: second safety layer

The technical lead tested the text rules on 86 new emergency sentences: 29 were missed, and 7 of 10 self-harm sentences. They supplied wider rules and a second layer.

- `lib/triage/danger.ts` scores letter pieces of a sentence. Its weights are in `danger.json`, written by `npm run danger:train`.
- It can only add a question or the support message.
- A `yes` to the general question is an alert even if the layer would no longer ask, so an answer is never lost.
- The support flag is also added to an alert. The alert does not change, and the text is not saved.
- The emergency and self-harm screens do not carry the two extra result lines: an emergency result shows only the advice and numbers (CLAUDE.md section 8).

### Measured

All sentences in `data/danger_examples.json` are written with AI. Rounds 1 to 3 were used to write the rules, so **only round 4 is a fair estimate**. Nothing is clinically reviewed.

| Round 4 | Rules only | Rules and second layer |
| --- | --- | --- |
| Danger sentences caught (alert or question) | 14 of 45 | 40 of 45 |
| Self-harm sentences caught | 1 of 12 | 7 of 12 |
| Ordinary sentences interrupted | 1 of 35 | 7 of 35 |

These come from a model trained on rounds 1 to 3. The saved model is also trained on round 4, and has no score of its own.

### Known false alarms

Found by trying sentences, and not changed, because the rules were supplied as tested:

| Sentence | Gives |
| --- | --- |
| "I have a rash", "I want a checkup" | support message (second layer) |
| "mera bacha roti nahi khata" (will not eat bread) | emergency: `roti nahi` is read as "does not cry" |
| "my son walks with a limp" | emergency |
| "sar dard se phat raha hai" (splitting headache) | emergency |
| "subah jism akar jata hai" (morning stiffness) | emergency |
| "sabzi kaatte hue ungli kat gayi" (small cut) | emergency |
| "munh mein ek taraf chhala hai" (mouth ulcer) | emergency |
| "jab wazan utha le to kamar mein dard hota hai" (lifting) | self-harm screen: `utha le` |
| "meri zindagi mein har waqt thakawat rehti hai" | self-harm screen |
| "main is ghar mein nahi rehna chahta" | self-harm screen |

## 1 January 2027: migration 0003 (file only, not applied)

A doctor could read intake answers and symptom checks directly with the public key, so no log would be kept. `open_visit_record` returns the record and logs the access, and the two direct read policies are dropped. Visit note policies stay. The technical lead tests the SQL before it is applied. The plan for Steps 4 and 5 is in `docs/steps-4-5-plan.md`.

## 1 January 2027: Step 4 choices

- The held symptom text is in `sessionStorage`, for 30 minutes. It is cleared on saving, "Discard", "Start again" and sign-out.
- An emergency check is never attached to a booking. The page and the API check this; `book_slot` checks only that the check is the caller's own.
- The location cookie is written in the browser, so the exact position never reaches the server.
- A visitor who signs in from the booking page, not from the result, gets the booking without the check. It is offered for saving on the next visit to the symptom page.

## 1 January 2027: false alarms corrected

Everyday meanings of `utha le`, `thakawat`, `nahi rehna`, `roti nahi`, `phat raha`, `jism akar` and `limp` no longer trigger. The self-harm part of the second layer leaves filler words out. Rounds 5 and 7 are new training sentences; rounds 4 and 6 are the test. These numbers replace the ones above.

| Rounds 4 and 6 | Rules only | Rules and second layer |
| --- | --- | --- |
| Danger sentences caught (alert or question) | 30 of 70 | 67 of 70 |
| Self-harm sentences caught | 10 of 24 | 18 of 24 |
| Ordinary sentences interrupted | 2 of 90 | 9 of 90 |

The sentences are AI-written. Some round 7 sentences were written after seeing earlier results, and `tests/unit/everyday.test.ts` requires quiet on the ordinary sentences of rounds 5 to 7, which includes the round 6 test sentences. So the numbers may be a little optimistic. Nothing is clinically reviewed.

### Still triggering

| Sentence | Gives |
| --- | --- |
| "sabzi kaatte hue ungli kat gayi" | emergency |
| "munh mein ek taraf chhala hai" | emergency |
| "sar dard se phat raha hai" | the general question, no alert |

### Wording the narrower rules no longer alert on

| Sentence | Now |
| --- | --- |
| "meri beti roti nahi" (a girl baby does not cry) | nothing; "rota nahi" still alerts |
| "my son is limp" | nothing |
| "nai paida hui bachi roti nahi" | general question |
| "bachay ka jism akar raha hai" (a fit), "the child has become limp" | general question |
| "ab aur nahi rehna chahta" | support message only |

## 1 January 2027: gaps in the narrowed rules closed

`roti nahi` alerts again unless it is about bread, `is limp` and `become limp` alert, `jism akar raha` and a kitchen cut ask, a cut-off finger alerts, and a one-sided mouth ulcer is quiet. `ab aur nahi rehna` gives the support message only, on purpose. `everyday.test.ts` no longer uses test round 6.

## 1 January 2027: Step 5 choices

- Migration 0003 is applied. Checked as the demo doctor before building.
- The record page calls `open_visit_record` once for each view. Links to it have `prefetch={false}`, and saving a note or completing a visit changes the page without loading it again.
- Intake text: each answer is checked on its own with the rules and the second layer. A flagged answer is not saved or logged.
- For a pediatrics visit with no age on record, the rules for a child apply.
- The second layer's general question is not asked on the intake form, only the rules' follow-up question.
- `demo:reset` removes the demo patients' visits and checks. A visit another account booked with a demo doctor is left alone.

### Not covered

The doctor's list shows today and later. A visit of an earlier day that was never completed is not listed.

## 1 January 2027: short intake answers

The second layer flagged "no", "nahi", "koi nahi" and similar as self-harm wording, so the form was not saved. Fixed:

- An answer made only of words such as no, none, nahi, koi or nothing skips the second layer (`isPlainAnswer` in `lib/intake/safety.ts`). The text rules still check it.
- The self-harm part also learned 113 short answers (round 8). The danger part did not change.
- Round 9 holds 70 more short answers as a test. Without the word rule, 3 of the 70 get the support message. With it, the unit tests save all of rounds 8 and 9. Rounds 4 and 6 are unchanged: danger 67 of 70, self-harm 18 of 24, ordinary 9 of 90. AI-written sentences, not clinically reviewed.
- The form still says to leave a question empty if there is nothing to say.

One gap of the word rule: "mujhe koi nahi" can also mean "I have no one", and only the text rules read it.

## 1 January 2027: admin approval and ratings

- Private doctor values are read only through `list_doctors_for_review`. Approving is a plain update of `doctors.status`, which the database allows only to an admin, records and logs.
- The admin can move a doctor to approved or rejected, never back to pending.
- A rejected doctor is not listed and takes no new bookings. Existing visits stay, and the doctor's public page answers "not found". A patient's visit card then shows the name without a link.
- The seed script gives demo doctors invented licence numbers (`DEMO-0001` onwards) and fills only empty ones.
- Ratings are stars only, from completed visits, and are never seeded. A patient sees their own; everyone else sees the average and the count.
- Ranking is availability 50, distance 30, rating 20 (CLAUDE.md section 14).
- Stars are radio buttons with a Save button, so moving with the arrow keys does not save.


## 2 January 2027: better symptom model

- The classifier reads letter pieces beside the sentence vector (`lib/triage/features.ts`), because Roman Urdu has no fixed spelling. It is trained on 826 sentences instead of 300.
- `data/symptom_holdout.json` holds 100 messy sentences that are only scored. Nothing trains on them.
- `mujhe` is no longer a plain word, so "mujhe koi nahi" is read by the second layer. "mujhe koi allergy nahi" still saves.

| Holdout, 100 sentences | Before | Now |
| --- | --- | --- |
| First suggestion correct | 52 | 84 |
| Correct within three | 75 | 96 |
| First correct, Roman Urdu (70) | 26 | 56 |

Safety layer on rounds 4, 6 and 9: danger 67 of 70, self-harm 18 of 24, ordinary 12 of 90 (was 9), short answers 3 of 70 before the word rule, and 27 of 94 typed complaints from the holdout get the general question.

**Every score here comes from sentences written with AI. None comes from real people, and nothing is clinically reviewed.**

### What a patient meets before the classifier

The holdout score is the classifier alone. In the app, the rules and the saved safety layer run first. Of the 100 holdout sentences, which are all ordinary complaints:

- 2 raise a full emergency alert (an old arm fracture that does not straighten, and a hoarse voice from a cold);
- 4 get a rule's follow-up question;
- 34 of the other 94 get the general safety question;
- 60 go straight to a result.

A "yes" or "not sure" to a question gives emergency advice. The safety rules were not changed.

Of the 826 training sentences, 30 get a rule's follow-up question and none alerts.

### Measured on a production build

| | Before | Now |
| --- | --- | --- |
| Server memory after start and one page | 513 MB | 522 to 528 MB |
| One symptom check, model loaded | 10 ms | 11 ms |
| `npm run model:train` | | about 1 minute, 599 MB |

## 2 January 2027: found in the full check, not changed

- Urdu pages show some English: doctors' qualifications (for example "MBBS, FCPS (Pediatrics)"), account names in the header and on the record page, licence numbers, AM and PM in times, and the browser's own date field.
- Most pages and actions took under 2 seconds. Sign-in, booking, cancelling, approving and the appointments and doctor list pages sometimes took 2 to 3.3 seconds. The admin page took 17.8 seconds once; the cause was not found.
- The admin page is very long at 360 px, because all 30 doctors are on one page.


## 2 January 2027: the safety question in two levels

- The second layer has two thresholds (`danger.json`: ask from 0.46, card from 0.26). A high score asks before any result. A middle score gives the result with the question above it. "No" hides the card and sends nothing.
- The question is now "Is this severe, did it start suddenly, or is it getting worse quickly?". The old wording asked "happening right now", which everybody answers with yes.
- Old fractures that name their time and a lost voice no longer raise an alert.

Figures recorded in `danger.json` for sentences not used in training: danger 52 of 70 stopped before a result and 67 of 70 with the card counted; typed complaints 9 of 96 stopped, 28 with the card counted. In the app with the saved layer, the 100 holdout sentences give: 60 straight to a result, 20 with the card, 15 asked first, 4 a rule's question, 1 alert. All sentences are written with AI and nothing is clinically reviewed.

### Old and recent fractures

The first list had `broke last` as harmless, which hid "my arm broke last night". Now a break is quiet only when the sentence also says that it is old (last year, months ago, pichle saal, bachpan) and has no word for today or yesterday. Everything else alerts, because a needless alert is the safer mistake.

One holdout sentence says only that an arm "was broken" and no longer straightens, without a time. It alerts again, so the 100 sentences give 20 with the card and 1 alert instead of 21 and none.

### Also

- A signed-in patient with consent who answers "yes" or "not sure" on the card has two saved checks: the suggestion, then the alert.

## 2 January 2027: lost connections

- `lib/supabase/fetch.ts` limits every Supabase call from the app: 8 seconds for a read with one retry, 15 seconds for a write, which is never sent twice.
- The limit ends with an `AbortError`. With the `TimeoutError` of the first version the database library retried three more times, and the error would have come after more than a minute.
- Calls to database functions are `POST`, so reads such as `get_next_open_slots` get 15 seconds and no retry.
- Renewing an expired session is retried by the sign-in library for about 30 seconds.
- With every call hanging, the error screen or message came after 15 to 16 seconds, and "Try again" recovered.

## 2 January 2027: small changes

- The approved doctors on the admin page are in a closed section.
- Urdu times use صبح (5:00 to 11:59), دوپہر (to 15:59), شام (to 18:59) and رات instead of AM and PM.
- One database test left four audit log rows behind on each run. Fixed in Step 8: the test cleanup removes the log rows by test user.

## 2 January 2027: change the time, reminders, health record

- The scope was added by the developer on 2 January. The database function is in `0005_reschedule.sql`.
- The doctor page and the new page share `SlotPicker`. The doctor page's HTML was compared before and after in ten states and was the same.
- The doctor gets no message when a patient moves a visit. The dashboard shows the new time.
- "Your old time is still kept" is said only after a refusal. After a lost answer the app cannot know whether the visit moved, so it does not say it.
- Reminders are worked out when `/patient` is opened. Nothing is stored or sent.
- A follow-up reminder ends when there is a later booked or completed visit with the same doctor. A visit with another doctor of the same specialty does not end it.
- The health record shows a saved check's specialties, not its urgency.
- `/patient/reschedule` and `/patient/history` use the app's shared loading and error screens.

## 2 January 2027: automatic checks, API file, coverage

### GitHub Actions

- Node.js 24, as on the developers' machine. No secrets and no placeholder values: typecheck, lint, the unit tests and the build all passed in a copy of the project without `.env.local`.
- `ONNXRUNTIME_NODE_INSTALL=skip` stops `onnxruntime-node` from downloading the CUDA files that it fetches by default on Linux x64.
- The workflow was rehearsed on Windows only. It has not run on GitHub.

### API description

- `docs/openapi.json` is OpenAPI 3.0.3. The unit test compares paths, methods, error codes and their statuses. It does not compare parameters, bodies or answer fields, and no OpenAPI validator was run.
- `DATABASE_UNAVAILABLE` is the one code outside `lib/api/errors.ts`. The developer chose to name it as the exception for `GET /health` and not to change the app.

### Coverage

- Unit tests, all of `lib/` (73 files), no threshold. The proposal asked for 80 percent. Lines are at 68.3, below it.

| Folder | Files | Lines % | Branches % | Functions % |
| --- | --- | --- | --- | --- |
| `lib/` as a whole | 73 | 68.3 (556/814) | 63.6 | 70.5 |
| `lib/*.ts` | 2 | 65.2 | 83.3 | 60.0 |
| `lib/admin` | 1 | 0.0 | 0.0 | 0.0 |
| `lib/api` | 4 | 45.5 | 55.6 | 45.5 |
| `lib/auth` | 3 | 13.5 | 23.5 | 18.2 |
| `lib/booking` | 4 | 34.4 | 35.7 | 56.3 |
| `lib/doctors` | 2 | 7.3 | 0.0 | 0.0 |
| `lib/history` | 2 | 33.3 | 14.3 | 58.3 |
| `lib/i18n` | 15 | 85.7 | 88.9 | 50.0 |
| `lib/intake` | 4 | 47.8 | 38.6 | 66.7 |
| `lib/ranking` | 3 | 100.0 | 93.3 | 100.0 |
| `lib/supabase` | 4 | 51.7 | 69.6 | 44.4 |
| `lib/triage` | 19 | 91.7 | 95.0 | 91.8 |
| `lib/validation` | 6 | 95.1 | 100.0 | 100.0 |
| `lib/visits` | 4 | 45.8 | 46.3 | 38.5 |

- What the unit tests miss is mostly the code that talks to the database, the session or the model: `admin/doctors`, `auth/`, `booking/appointments` and `checks`, `doctors/queries`, `history/checks`, `intake/visits`, `visits/doctor`, `notes` and `ratings`, `api/response` and `client`, the Supabase clients, `health.ts`, and `triage/embed`, `model`, `held-storage` and `save`.
- `npm run test:db` does not run that code either. It tests the database's own rules and functions, which those files call.
- The TypeScript of those files is exercised only by browser checks. Their scripts are not in the repository, so nothing repeats them automatically. Sign-up (`lib/auth/actions.ts`) and the language switch (`lib/i18n/actions.ts`) were not part of the latest full journey.
- `coverage/**` is ignored by ESLint, because the HTML report holds scripts.
