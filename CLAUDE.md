# CLAUDE.md: SehatLink

File version: 13 (2 January 2027)

Read this file fully before every task. If `AGENTS.md` exists in the root, read it too: it points to the documentation of the installed Next.js version. When your memory and the installed docs disagree, the installed docs win.

## 0. Working process: plan first, then implement

Every task has two phases. Never join them.

**Phase 1, PLAN ONLY.** The prompt starts with `PLAN ONLY`. Read this file, inspect the real project, write a plan, then check that plan against this file. Finish with a PLAN REPORT and stop. In this phase do not create, edit or delete files, do not install packages, and do not run any command that changes something. Commands that only read are fine.

**Phase 2, IMPLEMENT.** Start only when the developer pastes a prompt that starts with `APPROVED`. Do exactly what was approved, including the corrections in that prompt. If you must do something different, stop and explain before you do it. Finish with the TASK REPORT from section 12.

"Looks good", "ok" or silence is not an approval.

## 1. Project purpose

SehatLink is a Final Year Project (batch 2023–2027). It is a web platform in Urdu and English that takes a patient from "I feel unwell" to a booked visit with a suitable doctor. The doctor sees a structured intake summary before the visit.

It suggests a **medical specialty and an urgency level**. It never gives a diagnosis, a medicine or a dose.

**Current deadline:** a working demo on Monday 4 January 2027. Section 13 lists what is in scope until then. Do not build anything outside it.

## 2. Technology stack

| Layer | Choice | Reason |
| --- | --- | --- |
| Web app and API | Next.js 16 (App Router), TypeScript strict, Node.js 22.12 or newer | One codebase for pages and REST API |
| Styling | Tailwind CSS | In the approved proposal |
| Database and sign-in | Supabase free plan: PostgreSQL, Auth, Row Level Security | Free; no local database to install |
| Validation | Zod | One schema for server checks and types |
| Symptom model | `Xenova/paraphrase-multilingual-MiniLM-L12-v2` through `@huggingface/transformers`, plus our own small classifier, which reads the sentence vector and letter pieces | Pretrained, free, runs on a CPU, no GPU |
| Tests | Vitest, with `@vitest/coverage-v8` for coverage | Fast, simple |
| Automatic checks | GitHub Actions (`.github/workflows/ci.yml`): typecheck, lint, unit tests and build, without secrets | Every push to `main` and every pull request |

Do not add: Redis, WebSockets, microservices, a Python service, a paid API, a payment gateway, or any external LLM API. Patient text must never leave our own server and database.

Ask before adding any dependency that is not in this table, except the official Supabase packages (`@supabase/supabase-js`, `@supabase/ssr`) and `tsx` for scripts.

**Machine:** Windows 11, Node.js 24, about 8 GB RAM, no GPU, no Docker. Keep memory use low: load the model once, use quantised weights, and do not run extra services. The project lives in `D:\sehatlink`. `D:\node_modules` exists above it, so set the Turbopack root to the project folder.

**Git:** a private GitHub repo shared by two developers. Work happens on `main`. The developer runs every git command; do not run any, and leave work uncommitted.

## 3. Folder structure

```
app/
  (public)/            landing, symptom checker, doctor list and profile
  (auth)/              sign-in, sign-up
  patient/             appointments, change of time, intake, health record, reminders
  doctor/              dashboard, appointment detail
  admin/               doctor approval
  api/v1/              route handlers (thin: validate, call lib, respond)
components/            reusable UI, no data access
lib/
  auth/                current user and role checks
  supabase/            browser, server and admin clients
  triage/              emergency rules, embeddings, classifier, model.json
  ranking/             doctor scoring
  booking/             booking, cancelling and changing the time
  history/             the health record and saved symptom checks
  visits/              notes, ratings and reminders
  intake/              question sets and summary builder
  i18n/                one file for each feature, holding English and Urdu, and the helpers
  validation/          Zod schemas
  admin/, doctors/, api/, supabase/, time.ts, health.ts
data/                  symptom_examples.json and danger_examples.json (training), symptom_holdout.json
                       (scored, never trained on), symptom_test.csv (human-written test), DATA_NOTES.md
scripts/               seed, model download, train, evaluate
supabase/migrations/   numbered SQL files
tests/                 unit and database tests
docs/                  project documentation, with openapi.json (the API description)
.github/workflows/     the automatic checks
```

## 4. Coding standards

- TypeScript strict mode. No `any`. No unused code.
- Business logic lives in `lib/`, never inside a page, component or route handler.
- Functions in `lib/triage/emergency.ts`, `lib/ranking/` and `lib/intake/` are pure: no database, no network. This keeps them easy to test.
- Clear names, small files. Comment the reason, not the obvious.
- No fake behaviour. If something is not built, do not show a button for it.
- Every visible string comes from `lib/i18n`. No hardcoded text in components.

## 5. Architecture rules

- One Next.js application. Pages and components never query the database directly for writes; writes go through `/api/v1`.
- Route handlers check, in this order: signed-in user, role, input (Zod), ownership.
- The database rules are the real guard, because a signed-in user can call the database directly with the public key. Never rely on a route handler alone.
- The emergency check runs before the classifier on every symptom check. If it triggers, return the emergency result and skip the classifier and the doctor list.
- All data here is per user. If `cacheComponents` is enabled in `next.config`, turn it off, and record that in `docs/DECISIONS.md`.
- In Next.js 16 the session-refresh file is `proxy.ts`, not `middleware.ts`. It refreshes the session only. Real permission checks happen in route handlers and in the database.

## 6. Database

Conventions: `snake_case`, plural table names, `uuid` primary keys, `created_at timestamptz default now()`. Store times in UTC and show them in `Asia/Karachi`. Every change is a new numbered file in `supabase/migrations/`; never edit an applied file.

| Table | Main columns |
| --- | --- |
| `profiles` | `id` (= `auth.users.id`), `role` (`patient`, `doctor`, `admin`), `full_name`, `preferred_language` (`ur`, `en`) |
| `specialties` | `id` (text slug), `name_en`, `name_ur` |
| `clinics` | `id`, `name_en`, `name_ur`, `city`, `area`, `latitude`, `longitude` |
| `doctors` | `id`, `profile_id` (nullable, unique), `clinic_id`, `specialty_id`, `name_en`, `name_ur`, `qualifications`, `experience_years`, `fee_pkr`, `rating_avg` (nullable), `rating_count` default 0, `status` (`pending`, `approved`, `rejected`), `gender` (`female`, `male`), `licence_no` (nullable, max 50), `approved_by` (nullable), `approved_at` (nullable), `is_demo` |
| `slots` | `id`, `doctor_id`, `starts_at`, `ends_at`; unique (`doctor_id`, `starts_at`) |
| `symptom_checks` | `id`, `patient_id`, `input_text`, `language`, `age_years`, `kind` (`emergency`, `suggestion`, `unclear`, `unsupported`), `matched_rules` (text[]), `consented_at`, `urgency`, `results` (jsonb), `model_version` |
| `appointments` | `id`, `slot_id`, `patient_id`, `doctor_id`, `symptom_check_id` (nullable), `status` (`booked`, `cancelled`, `completed`, `missed`), `cancelled_at` |
| `intake_responses` | `id`, `appointment_id` (unique), `answers` (jsonb), `submitted_at` |
| `visit_notes` | `id`, `appointment_id` (unique), `doctor_id`, `note`, `follow_up_date` (nullable) |
| `audit_log` | `id`, `actor_id`, `action`, `entity`, `entity_id` |
| `ratings` | `appointment_id` (primary key), `doctor_id`, `stars` (1 to 5) |

Rules that must hold in the database itself, not only in code:

1. **No double booking.** A partial unique index on `appointments(slot_id)` where `status <> 'cancelled'`.
2. **Booking goes through a function.** `book_slot(p_slot_id, p_symptom_check_id)` checks that the caller is a patient, the slot is in the future, the doctor is approved, and that any symptom check belongs to the caller. It raises `SLOT_TAKEN` when the unique index rejects the row. Patients have no direct insert policy on `appointments`.
3. **Free slots without leaking patients.** `get_open_slots(p_doctor_id, p_from, p_to)` returns free slot times only. Nobody can list another patient's appointments.
4. **Nobody chooses their own role.** The sign-up trigger always creates a `patient`, and ignores any role sent by the browser. Users cannot update `profiles.role`.
5. **No overlaps.** One doctor's slots never overlap (exclusion constraint). One patient cannot hold two booked visits whose times overlap; `book_slot` checks this after locking the patient's profile row. Several visits at different times are fine.
6. **Row Level Security is on for every table.**
   - Patient: own rows only. A patient may read the visit note and follow-up date of their own completed visit.
   - Doctor: appointments, intake and notes only where `appointments.doctor_id` is their own doctor row. A doctor may read a symptom check only when it is attached to a non-cancelled appointment with that doctor. Access to patient profiles, symptom checks and intake covers non-cancelled appointments only.
   - Visit notes: only the doctor writes. The patient reads a note only when the appointment is completed.
   - Admin: doctors and clinics. Admin has no access to appointments, symptom text, intake or notes.
   - Public: approved doctors, clinics and specialties, read only. A doctor's `gender` is public; `licence_no`, `approved_by` and `approved_at` are not.
   - Symptom checks: only the server (`service_role`) inserts them, so a patient cannot forge a system result. A patient may delete their own check unless a non-cancelled appointment uses it. Self-harm (crisis) checks are never stored.
7. `security definer` functions set `search_path = ''`, use full table names, and are not executable by `anon` unless they are public reads.
8. **Completing a visit.** `complete_appointment(p_appointment_id)` allows only that appointment's doctor, only status `booked`, and only from the visit's calendar day in `Asia/Karachi`. It is logged in `audit_log`.
9. **Next free slots.** `get_next_open_slots()` is a public read: one row per approved doctor with `doctor_id` and the earliest free future slot. The ranking step needs it.
10. **Recording approval.** A trigger on `doctors.status` sets `approved_by` and `approved_at` when the status becomes `approved`, and clears both otherwise.
11. **No stored summary.** `intake_responses` keeps the answers only. The app builds the summary from them when the doctor opens the visit.
12. **Ratings.** Stars only, no text. One for each appointment, written only by `rate_visit(p_appointment_id, p_stars)`: the visit's own patient, and only after it is completed. A trigger keeps `doctors.rating_avg` and `rating_count`. A patient reads only their own rating. Never seed or invent ratings.
13. **Doctor review.** `list_doctors_for_review()` is the only way to read `licence_no`, `approved_at` and the approver's name, and only for an admin.
14. **Changing the time of a visit.** `reschedule_appointment(p_appointment_id, p_slot_id)` allows only the visit's own patient, only a booked visit that has not started, and only a free future time of the same approved doctor that does not overlap another booked visit of that patient. The visit keeps its id, so its symptom check and intake answers stay. It raises `NOT_FOUND`, `NOT_RESCHEDULABLE`, `SLOT_IN_PAST`, `TIME_OVERLAP` or `SLOT_TAKEN`, and is logged in `audit_log`.

## 7. API conventions

Base path `/api/v1`. JSON only. Success: `{ "data": ... }`. Failure: `{ "error": { "code": "SLOT_TAKEN", "message": "..." } }`. Never return a raw database error or stack trace.

| Method and path | Who | Purpose |
| --- | --- | --- |
| `GET /health` | Public | App and database status |
| `POST /symptom-checks` | Public | Emergency check, then top 3 specialties. Saved only for a signed-in patient who gave consent |
| `GET /doctors?specialty=&area=&gender=&maxFee=` | Public | Ranked doctors with score and reasons. The patient's rounded location comes from the `near` cookie, never the address |
| `GET /doctors/:id` | Public | Profile |
| `GET /doctors/:id/slots?from=&to=` | Public | Free slots |
| `POST /appointments` | Patient | Book. `409 SLOT_TAKEN` if already booked |
| `GET /appointments` | Patient, Doctor | Own appointments |
| `POST /appointments/:id/cancel` | Patient | Cancel a future booking |
| `POST /appointments/:id/reschedule` | Patient | Body `{ slotId }`. Move a future booking to a free time of the same doctor. `409 NOT_RESCHEDULABLE`, `SLOT_TAKEN`, `SLOT_IN_PAST` or `TIME_OVERLAP` |
| `DELETE /symptom-checks/:id` | Patient | Delete an own saved check. `409 CHECK_IN_USE` while a visit that is not cancelled uses it |
| `GET`, `PUT /appointments/:id/intake` | Patient writes, Doctor reads | Intake answers and summary |
| `PUT /appointments/:id/notes` | Doctor | Visit note, follow-up date |
| `POST /appointments/:id/complete` | Doctor | Mark completed |
| `GET /admin/doctors` | Admin | All doctors with status, licence number and approval record |
| `PATCH /admin/doctors/:id` | Admin | Approve or reject |
| `PUT /appointments/:id/rating` | Patient | 1 to 5 stars for a completed visit. `409 NOT_COMPLETED` before that |

`POST /symptom-checks` takes `{ text, ageYears?, sex?, consent, answer? }` and returns `{ kind, urgency, matchedRules, specialties: [{ id, confidence, icd10Chapter }], checkId, modelVersion, followUp, caution, support }`. `support` is true when the second safety layer asks for the self-harm support message; such a text is never saved. An empty `followUp.signs` is the one general safety question asked before any result (section 8). `caution` is true when the same question is shown above a result that is already given. In both cases `yes` or `not_sure` then gives `emergency` with `matchedRules` `model:danger`. `followUp` is `null` or `{ signs }`: one question about a watched word, answered by sending the same request with `answer` (`yes`, `no`, `not_sure`; not sure counts as yes). While it is set, `kind` is `unclear`, `specialties` is empty and nothing is saved. `kind` is `emergency`, `crisis`, `suggestion`, `unclear` or `unsupported`. For `emergency` and `crisis`, `specialties` is empty. The route verifies the user and consent, then saves with the server key.

Status codes: 400 invalid input, 401 not signed in, 403 wrong role, 404 not found or not yours, 409 conflict, 429 too many requests, 500 unexpected.

## 8. Medical safety rules (never weaken these)

- The emergency rules run first, in Urdu script, Roman Urdu and English. When a rule is uncertain, it triggers.
- An emergency result shows only: go to the nearest emergency department now, and the emergency numbers (Rescue 1122 and Edhi 115, kept in one constant; the developer confirms both before the demo). No doctor list, no booking button.
- A message that suggests self-harm or suicide gets a fixed, kind support message that urges the person to contact someone they trust and emergency help now. The classifier never answers it.
- Results name a specialty, never a disease the patient "has".
- Low confidence means General Physician comes first.
- Every result shows, in the current language, that this is guidance and not a diagnosis.
- Never output a medicine name or a dose.
- Before typing, the patient sees one screen with a list of danger signs to tick, with "None of these" and "I am not sure". Any tick, or "not sure", gives emergency advice. Nothing from that screen is sent or saved.
- Text rules are the second layer. The classifier can never cancel an alert.
- After the rules, a small trained check (`lib/triage/danger.ts`) catches wording the rules miss. It can only add caution: if the rules are clear it may ask one general question (severe, started suddenly, or getting worse quickly?), and it may add the self-harm support message. A high score asks the question before any result. A middle score gives the result with the question above it, and `yes` or `not sure` there gives the emergency screen. It never removes an alert, never asks a second question, and works without the sentence model.
- Every suggestion, unclear and unsupported result also says to call 1122 if it gets worse, and that help is available for thoughts of self-harm.
- Show "not clinically reviewed" until a doctor signs the rules.

## 9. Security requirements

- Secrets live only in `.env.local`, which is git-ignored. `.env.example` holds names without values.
- `SUPABASE_SECRET_KEY` is used only in `scripts/` (including database test setup) and `lib/supabase/admin.ts`, never in a file the browser can load.
- Never log symptom text, intake answers, notes, tokens or passwords.
- Validate every input with Zod on the server. Symptom text: 3 to 1000 characters.
- Render user text as text. Never use `dangerouslySetInnerHTML`.
- Limit `POST /symptom-checks` to 20 requests per 10 minutes per IP address (in memory is enough for now; note the limit in `docs/DECISIONS.md`).
- Only invented patients and doctors. Demo doctors carry a visible "Demo" badge.

## 10. Design direction

Calm, clear, medical. Plain white cards on a light background, one primary colour, plenty of space. No gradients, no decorative animation.

- Primary: teal `#0F766E`. Text: slate `#0F172A`, secondary `#475569`. Background `#F8FAFC`, border `#E2E8F0`.
- Red `#B91C1C` is for emergencies and errors only. Amber `#B45309` is for "see a doctor soon".
- English font Inter. Urdu font Noto Nastaliq Urdu with line height of at least 2. Body text at least 16 px.
- Spacing in steps of 4 px. Corner radius 12 px on cards, 8 px on inputs and buttons.
- Language is kept in a `lang` cookie. The root layout sets `<html lang dir>`. Use logical classes (`ms-`, `me-`, `ps-`, `pe-`, `text-start`), never `left` or `right`.
- Every screen has a loading, an empty and an error state. Every input has a label. Everything works with the keyboard and at 360 px width.

## 11. Commands (Windows PowerShell)

```powershell
npm run dev              # start on http://localhost:3000
npm run typecheck        # TypeScript check
npm run lint
npm test                 # unit tests
npm run test:coverage    # unit tests with coverage of lib/, report in coverage/
npm run test:db          # booking and access tests against the Supabase project
npm run seed             # demo specialties, clinics, doctors, slots, users
npm run model:download   # fetch the language model once, then it works offline
npm run model:train      # train the small classifier, writes lib/triage/model.json
npm run model:eval       # score on data/symptom_test.csv, writes docs/MODEL_REPORT.md
npm run danger:train     # train the second safety layer, writes lib/triage/danger.json
npm run demo:reset       # show the demo patients' visits and checks; removes them only with --confirm
npm run check:env        # check that .env.local has every name, without showing values
npm run build
```

Environment variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `DEMO_USER_PASSWORD`.

You cannot apply migrations yourself. When a new SQL file is ready, stop and ask the developer to run it in the Supabase SQL Editor, then continue.

## 12. Testing and definition of done

A feature is done only when all five are true:

1. The code is finished.
2. `npm run typecheck`, `npm run lint` and `npm test` pass.
3. You ran the feature and saw the expected behaviour.
4. Nothing that worked before is broken.
5. `docs/PROGRESS.md` is updated.

Use exactly these status words: **Planned, In development, Implemented, Tested, Verified.** Never write Tested or Verified without having run it. If a test fails, fix the cause. Do not delete, skip or loosen the test.

End every task with this report:

```
TASK REPORT
- Files changed:
- What works now, and how I checked it:
- Commands run, with real results:
- Not done, or not checked:
- Known problems:
- What the developer must do next:
```

## 13. Scope for Monday 4 January 2027

**In scope:** sign-up and sign-in, three roles, symptom checker with emergency check, ranked doctors with reasons, slots, booking and cancelling, intake form with summary (a form, not a chat), doctor dashboard with notes, simple appointment history, doctor approval, ratings (stars only, after a completed visit), changing the time of a visit, reminders shown inside the app (a coming visit and a follow-up date), a health record page with completed visits and saved symptom checks, automatic checks on GitHub, an OpenAPI file for the API, a coverage measurement of `lib/`, every one of these screens in Urdu and English.

No new features after Sunday 3 January, 2 pm.

**After Monday (do not build now):** email reminders, written reviews, no-show prediction, WhatsApp or SMS, live updates, clinic staff accounts, deployment, 80% coverage, payment, voice.

## 14. Never change without the developer's approval

- The stack in section 2, or adding a paid service.
- The safety rules in section 8 and the database rules in section 6.
- Table or column names after a migration has been applied.
- Removing or hiding a working feature to fix another problem.
- The weights in `lib/ranking/` and the specialties list.
- Ranking works only inside the chosen specialty.

Ranking, approved 1 January 2027: availability 50, distance 30, rating 20. Rating part: `smoothed = (average x count + 3.5 x 5) / (count + 5)`, then `(smoothed - 1) / 4`. Without a location, the other two weights are divided so that they still add up to 100. The rating is given as a reason only when there is at least one.
