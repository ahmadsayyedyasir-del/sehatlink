# Steps 4 and 5: plan

Written 1 January 2027. Status: **Planned**. Nothing here is built, except that the migration file of part F exists and is not applied.

Read `CLAUDE.md` first. Build only after a prompt that starts with `APPROVED`. Demo: Monday 4 January 2027. No new features after Sunday 3 January, 2 pm.

- **Step 4:** ranking, and one journey from symptom check to booking (parts B and C).
- **Step 5:** intake, doctor pages, the patient's note (parts D to G).
- **Step 6, only if time remains:** the admin approval page.

## A. Decisions already made by the developer

1. Migration 0003 is approved as a file. It is applied only after the technical lead's SQL test.
2. The patient's location is rounded to about 1 km and kept in a short-lived cookie. It never appears in the address bar.
3. "Where are you?" only affects the ranking.
4. A signed-out visitor's symptom text is held in the browser tab, and offered for saving after sign-in.
5. The danger and self-harm rules also run on intake text. Self-harm text is never stored or logged.
6. The admin approval page is Step 6, only if time remains.

Ranking: only doctors of the chosen specialty, availability 60 percent and distance 40 percent, reasons shown to the patient, no ratings.

## What already exists

| Part | Where |
| --- | --- |
| Doctor list and filters | `app/(public)/doctors/page.tsx`, `lib/doctors/queries.ts`, `lib/doctors/values.ts` (10 specialties, 6 areas), `lib/validation/booking.ts` |
| Order by next free slot | `lib/ranking/next-slot.ts`, using `get_next_open_slots()` |
| Doctor page, confirm, book | `app/(public)/doctors/[id]/page.tsx`, `components/ConfirmBooking.tsx` (posts only `slotId` today) |
| Booking API | `app/api/v1/appointments/route.ts` already accepts `symptomCheckId`; `book_slot` checks it belongs to the caller |
| Visit list | `lib/booking/appointments.ts` (`listVisits`, used for both roles), `components/VisitCard.tsx` |
| Symptom checker | `components/SymptomChecker.tsx`, `lib/triage/check.ts` |
| Safety rules | `screen()` in `lib/triage/emergency.ts`, `dangerCheck()` in `lib/triage/danger.ts` |
| Doctor area | `app/doctor/page.tsx` is a placeholder, as is `app/admin/page.tsx` |
| Database | `intake_responses` and `visit_notes` with policies; `complete_appointment()` (0002) |

## B. Ranking (Step 4)

Applies only when a specialty is chosen. Without one, the list stays ordered by next free slot.

- `availability = max(0, 1 − days until the next free slot / 14)`; no free slot gives 0.
- `distance = max(0, 1 − km from the patient to the clinic / 20)`.
- `score = 0.6 × availability + 0.4 × distance`.
- Without a location: `score = availability`.
- Equal scores: earlier slot first, then English name.

New pure file `lib/ranking/score.ts`: the weights, the great-circle distance and the sort. Area, gender and fee stay plain filters.

Each card shows its reasons in the current language: the next free time, and "about N km away" when a location is set. No score number is needed on the page; the API returns `score` and `reasons`. Ratings are not used or shown.

**Location.** A "Where are you?" control on the doctor list, with two choices: use the browser's location, or pick one of the six areas (the centre of that area's clinics, from `clinics.latitude` and `longitude`). The value is rounded to 2 decimals (about 1 km) **before** it is stored, in a cookie `near` with `Max-Age` 1800 and `SameSite=Lax`. A "Clear" button removes it. The server validates the cookie with Zod and ignores a bad value. The location is never put in a link, saved in the database or logged.

`CLAUDE.md` section 7 lists `lat` and `lng` in `GET /doctors`. Change it: the route reads the `near` cookie. Update `docs/API_DOCUMENTATION.md` too.

## C. One journey (Step 4)

1. A saved check has a `checkId`. The "See doctors" link in `components/SymptomResult.tsx` carries `specialty` and `check`.
2. The doctor list, doctor page (day and time links, sign-in `next` address) keep `check`. Validate it as a uuid; drop it otherwise.
3. The confirm card says, when `check` is present: "The doctor will see your symptom check." Offer a tick box to leave it out. The consent text today only says the check is saved to the account, so this sentence is required.
4. `ConfirmBooking` posts `{ slotId, symptomCheckId }`.
5. An emergency or crisis result never links to booking.

**Signed out.** For `suggestion`, `unclear` and `unsupported` results without `support`, keep the form values and the follow-up answer in `sessionStorage`. After sign-in, the symptom page offers "Save this check to my account", which posts the same request with `consent: true`. Clear the storage after saving, on "Start again" and on sign-out. Never store an emergency, crisis or `support` text there.

## D. Intake (Step 5)

A form, not a chat. Common questions, then three for the doctor's specialty. Both languages. Every answer is optional except the first.

| id | Question (English) | Input |
| --- | --- | --- |
| `complaint` | What is the main problem? | text, filled in from the linked check |
| `since` | Since when? | today, 2–7 days, 1–4 weeks, longer |
| `severity` | How bad is it? | mild, moderate, severe |
| `medicines` | Which medicines are you taking? | text |
| `allergies` | Do you have any allergies? | text |
| `conditions` | Any long-term illness? | text |

| Specialty | Three questions (all short text or yes/no) |
| --- | --- |
| general-physician | Fever? · Change in appetite or weight? · Has this happened before? |
| cardiology | Worse on walking or climbing? · Palpitations? · High blood pressure or diabetes? |
| dermatology | Where on the body? · Does it itch or hurt? · Any new soap, cream or food before it started? |
| gastroenterology | Related to food? · Vomiting or loose motions? · Change in stool colour? |
| orthopedics | Which joint or part? · Any fall or injury? · Worse with movement or rest? |
| ent | Which side? · Change in hearing? · Blocked nose or sore throat? |
| ophthalmology | Which eye? · Change in sight? · Redness or discharge? |
| neurology | How often does it happen? · Numbness or weakness? · Trouble sleeping? |
| gynecology | Date of last period? · Are you pregnant or could you be? · Are periods regular? |
| pediatrics | Child's age? · Feeding and drinking normally? · Vaccinations up to date? |

No question asks for a dose, and the app never suggests a medicine.

- `lib/intake/questions.ts` (ids and types), `lib/intake/summary.ts` (pure: answers to labelled lines, empty ones left out). Texts in `lib/i18n/intake.ts`.
- Stored as `{ questionId: value }` in `intake_responses.answers`, with `submitted_at`. No stored summary. Zod: known ids only, text at most 500 characters each (the column allows 20000 bytes).
- Editable while the visit is `booked` and has not started (the 0002 policies already say so).
- `GET` and `PUT /appointments/:id/intake`. Check order: signed in, role, Zod, ownership. Patient writes; the doctor reads through part F only.

**Safety on intake text.** The server checks each text answer on its own before saving, never joined together, so words from two answers cannot combine into a false alarm. The strictest result of any answer applies.

- `screen()` gives crisis: save nothing, log nothing, show the support message.
- `dangerCheck()` says support: show the support message and do not save, as the symptom check does. The patient is told it was not saved.
- `screen()` gives an alert: save the answers and show only the emergency advice.
- `screen()` asks a follow-up: show the same question; yes or not sure gives the emergency advice.

Decided on 1 January 2027: keep the strict rule. If the second layer says support for an answer, show the message and do not save, even though a false alarm then blocks the intake until the patient rewords it.

## E. Doctor pages (Step 5)

All use `requireRole("doctor")`.

- `/doctor`: today's visits (Asia/Karachi), then upcoming, from `listVisits`. Loading, empty and error states.
- `/doctor/appointments/[id]`: intake summary, the attached symptom check (text, result, urgency, marked as not a diagnosis), note and follow-up date, "Mark completed".
- `PUT /appointments/:id/notes` `{ note, followUpDate? }`: note 1–4000 characters; insert or update on `appointment_id`, with the doctor's own `doctor_id`.
- `POST /appointments/:id/complete`: calls `complete_appointment`. Add `NOT_COMPLETABLE` and `TOO_EARLY` (both 409) to `lib/api/errors.ts` and both languages.

Never log notes or answers. Render all patient text as text.

## F. Migration 0003 (`supabase/migrations/0003_visit_record.sql`)

Written, not applied. The developer runs it in the Supabase SQL Editor after the SQL test. Never edit it after that.

- New function `open_visit_record(p_appointment_id uuid) returns jsonb`: `security definer`, `search_path = ''`, only the appointment's doctor, not a cancelled visit, else `NOT_FOUND`. It returns the visit, patient name, attached symptom check, intake and note, and writes one `audit_log` row (`record_viewed`, ids only).
- Grant: `execute` to `authenticated`; revoked from `public` and `anon`.
- Dropped policies: `symptom_checks_doctor_read_attached`, `intake_doctor_read`. No table grant changes. `visit_notes` policies stay, so saving a note keeps working.

The app has no doctor reads of those two tables today, so it works the same before and after. The record page of part E needs it applied.

After applying, in `tests/db/access.test.ts`: the doctor's direct reads of `symptom_checks` and `intake_responses` must now return no rows, and add tests for the function (own, other doctor, cancelled, patient, signed out, audit row).

The record is logged on every render of the record page. Call the function once per request, and do not prefetch the page.

## G. Patient (Step 5)

- Appointments page: "Fill intake form" on upcoming visits (`/patient/intake/[id]`), and on completed visits the note and follow-up date (the `visit_notes_patient_read_completed` policy).

## Order and checks

1. Ranking with unit tests (weights, no location, no slot, ties).
2. Journey and held text.
3. Intake: pure parts and tests, then API, then page, including the safety cases.
4. Apply 0003 (developer), then doctor pages.
5. Patient note, database tests, docs.

Each part ends with typecheck, lint, unit tests, build, and a browser check in both languages at 360 px and 1280 px. Update `docs/PROGRESS.md`, `docs/API_DOCUMENTATION.md` and `docs/DECISIONS.md`.

**Demo risk.** A visit can be completed only on its own day, and only a future slot can be booked. Before presenting, book a slot later the same day with the demo doctor.
