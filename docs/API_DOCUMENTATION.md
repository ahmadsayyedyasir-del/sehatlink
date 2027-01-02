# API

Base path `/api/v1`. JSON only. Only the routes that exist are listed.

The same routes as an OpenAPI 3.0 file: [openapi.json](openapi.json). `tests/unit/openapi.test.ts` fails when a route method or an error code there differs from the code. Parameters and answer fields are not compared, so change both files with the route.

- Success: `{ "data": ... }`
- Failure: `{ "error": { "code": "SLOT_TAKEN", "message": "..." } }`
- Signed-in routes use the session cookie that sign-in sets.
- Times are UTC in ISO 8601.

## Error codes

| Code | Status | Meaning |
| --- | --- | --- |
| `INVALID_INPUT` | 400 | A parameter or the body is not valid |
| `NOT_SIGNED_IN` | 401 | No session |
| `WRONG_ROLE` | 403 | This role cannot use the route |
| `NOT_FOUND` | 404 | Missing, not approved, or not yours |
| `SLOT_TAKEN` | 409 | The slot has just been booked |
| `TIME_OVERLAP` | 409 | The patient has a booked visit at that time |
| `SLOT_IN_PAST` | 409 | The slot has started |
| `NOT_CANCELLABLE` | 409 | Already cancelled, completed or started |
| `NOT_RESCHEDULABLE` | 409 | The time of a cancelled, completed or started visit cannot change |
| `CHECK_IN_USE` | 409 | A visit that is not cancelled uses the symptom check |
| `NOT_COMPLETABLE` | 409 | The visit is not booked any more |
| `TOO_EARLY` | 409 | A visit cannot be completed before its day |
| `NOT_EDITABLE` | 409 | The intake form is closed for this visit |
| `NOT_COMPLETED` | 409 | Only a completed visit can be rated |
| `TOO_MANY_REQUESTS` | 429 | More than 20 symptom checks in 10 minutes from one address |
| `UNEXPECTED` | 500 | Anything else. No details are given |

`GET /health` also answers 500 with `DATABASE_UNAVAILABLE`.

The server gives the database 8 seconds to answer a read and tries once more, and 15 seconds for a write, which is never sent twice. Calls to database functions are sent as `POST`, so they count as writes. After that a route answers `UNEXPECTED`, and a page shows its error screen with "Try again".

## GET /health

Public. `{ "data": { "app": "ok", "database": "ok" } }`

## POST /symptom-checks

Public. Emergency and self-harm rules first, then up to three specialties.

```json
{ "text": "3 to 1000 characters", "ageYears": 30, "sex": "female", "consent": false, "answer": "no" }
```

Only `text` is required. `ageYears` is 0 to 120, `sex` is `female` or `male`, `consent` is false by default, and `answer` (`yes`, `no`, `not_sure`) answers the follow-up question.

```json
{
  "data": {
    "kind": "suggestion",
    "urgency": "soon",
    "matchedRules": [],
    "specialties": [{ "id": "dermatology", "confidence": 0.9, "icd10Chapter": "L00-L99" }],
    "checkId": null,
    "modelVersion": "logreg-0000000000",
    "followUp": null,
    "caution": false,
    "support": false
  }
}
```

| `kind` | Meaning | `specialties` |
| --- | --- | --- |
| `emergency` | A danger sign. `matchedRules` names it; `followup:` marks a yes or not sure answer | empty |
| `crisis` | Self-harm. Never stored, and `matchedRules` is empty | empty |
| `suggestion` | Confident enough | three |
| `unclear` | Low confidence, General Physician first | three |
| `unsupported` | Teeth and gums, sick animals, or not about health | empty |

When a watched word appears without a full match, `followUp` is `{ "signs": ["chest"] }`, `kind` is `unclear`, `specialties` is empty and nothing is saved. Send the same body again with `answer`.

`followUp: { "signs": [] }` is the general safety question, asked before any result: is this severe, did it start suddenly, or is it getting worse quickly? `yes` or `not_sure` answers `emergency` with `matchedRules: ["model:danger"]`; `no` gives the normal result. There is never a second question.

`caution: true` means: the result is given, and the same general question is shown above it. `yes` or `not_sure`, sent as `answer` with the same request, answers `emergency` with `matchedRules: ["model:danger"]`. `no` needs no request. It is false after an answer, beside a follow-up question and with an emergency or crisis result. A result with `caution` is saved like any other.

`support: true` means: show the self-harm support message above the result. It can come with any kind except `crisis`, and the text is then never saved. If the sentence model fails while it is true, the answer is `unclear` with no specialties.

`checkId` is set only when the caller is a signed-in patient, `consent` is true, the kind is not `crisis`, `support` is false and no follow-up is open. `sex` is used for ordering and is not stored.

`urgency` is `emergency`, `soon`, `routine` or `null`. It is `soon` when the follow-up question was asked, when the age is under 5 or 65 and over, or when the text has: fever, vomiting or loose motions; a strong, sudden or worsening complaint; pain called "very" bad; a fall or twist; blood, a lump, yellowness, weight loss or a mole; or pregnancy. Everything else is `routine`. These rules are not clinically reviewed.

The ICD-10 value is the usual chapter of the suggested specialty, not a statement about the patient.

Errors: `INVALID_INPUT`, `TOO_MANY_REQUESTS`.

## GET /doctors

Public. Approved doctors. All parameters are optional, and an empty value means any.

With `specialty`, they are ranked: 50 percent how soon they are free (`1 − days / 14`), 30 percent distance (`1 − km / 20`), neither below 0, and 20 percent rating. The rating part is `(smoothed − 1) / 4`, where `smoothed = (average × count + 3.5 × 5) / (count + 5)`, so a doctor with no rating counts as 3.5 stars. Without a location, availability and rating are divided by 0.7. Without `specialty`, the earliest free slot comes first and `score` is `null`.

The location is read from the `near` cookie (`31.51_74.35`, rounded to about 1 km, kept 30 minutes). It is never a parameter. A bad value is ignored.

Each doctor has `score`, `reasons: { nextSlot, distanceKm, rating }` (`rating` is `{ average, count }`, or `null` without ratings) and `location: { latitude, longitude }` (the clinic's).

| Parameter | Accepted values |
| --- | --- |
| `specialty` | `general-physician`, `cardiology`, `dermatology`, `gastroenterology`, `orthopedics`, `ent`, `ophthalmology`, `neurology`, `gynecology`, `pediatrics` |
| `area` | `Gulberg`, `Johar Town`, `Model Town`, `DHA`, `Allama Iqbal Town`, `Garden Town` |
| `gender` | `female`, `male` |
| `maxFee` | Whole number of rupees, up to 6 digits |

Each doctor: `id`, `nameEn`, `nameUr`, `qualifications`, `experienceYears`, `feePkr`, `gender`, `isDemo`, `ratingAvg` (or `null`), `ratingCount`, `specialty { id, nameEn, nameUr }`, `clinic { nameEn, nameUr, city, area }`, `nextSlot` (time or `null`).

Errors: `INVALID_INPUT`.

## GET /doctors/:id

Public. One approved doctor, with the fields above except `nextSlot`. Errors: `NOT_FOUND`.

## GET /doctors/:id/slots?from=&to=

Public. Free future slots: `[{ id, startsAt, endsAt }]`. `from` defaults to now and `to` to 14 days after `from`. At most 31 days are returned.

Errors: `INVALID_INPUT`, `NOT_FOUND`.

## POST /appointments

Patient. Body:

```json
{ "slotId": "uuid", "symptomCheckId": "uuid, optional" }
```

`symptomCheckId` must be the caller's own check, and not an emergency one. Otherwise `NOT_FOUND`.

Answers 201 with `{ "data": { "id": "uuid" } }`.

Errors: `NOT_SIGNED_IN`, `WRONG_ROLE`, `INVALID_INPUT`, `NOT_FOUND`, `SLOT_TAKEN`, `TIME_OVERLAP`, `SLOT_IN_PAST`.

## GET /appointments

Patient or doctor: their own visits, in no particular order. Each: `id`, `status` (`booked`, `cancelled`, `completed`, `missed`), `startsAt`, `endsAt`, `patientName` (empty for a doctor on a cancelled visit), `doctor { id, nameEn, nameUr, feePkr, isDemo, hasPage, specialty, clinic }`. `hasPage` is false when the doctor is no longer approved: the name is then shown without a link.

Errors: `NOT_SIGNED_IN`, `WRONG_ROLE` (admin).

## POST /appointments/:id/cancel

Patient. No body. Answers `{ "data": { "id": "uuid", "status": "cancelled" } }`.

Errors: `NOT_SIGNED_IN`, `WRONG_ROLE`, `NOT_FOUND`, `NOT_CANCELLABLE`.

## POST /appointments/:id/reschedule

Patient. Body `{ "slotId": "uuid" }`. Moves the patient's own booked visit to a free time of the same doctor. The visit keeps its id, symptom check and intake answers. Answers `{ "data": { "id": "uuid" } }`.

Errors: `NOT_SIGNED_IN`, `WRONG_ROLE`, `INVALID_INPUT`, `NOT_FOUND` (not the caller's visit, or not a time of that approved doctor), `NOT_RESCHEDULABLE`, `SLOT_IN_PAST`, `TIME_OVERLAP`, `SLOT_TAKEN`. The old time is kept after every refusal.

## DELETE /symptom-checks/:id

Patient. No body. Deletes an own saved check. Answers `{ "data": { "id": "uuid" } }`.

Errors: `NOT_SIGNED_IN`, `WRONG_ROLE`, `NOT_FOUND` (also another patient's check), `CHECK_IN_USE` (a visit that is not cancelled uses it).

## GET /appointments/:id/intake

The patient of the visit, or its doctor. Patient: `{ answers, submittedAt, questions: [{ id, type }], editable, summary }`. Doctor: `{ answers, submittedAt, summary }`, read through `open_visit_record`, so each call is logged. `summary` is `[{ id, type, value }]` in form order, answered questions only.

Errors: `NOT_SIGNED_IN`, `WRONG_ROLE` (admin), `NOT_FOUND`.

## PUT /appointments/:id/intake

Patient. Body:

```json
{ "answers": { "complaint": "...", "since": "days" }, "followUp": "yes, no or not_sure, only after a question" }
```

Only the questions of the doctor's specialty (`lib/intake/questions.ts`). `complaint` is required; text is at most 500 characters; empty answers are left out. Allowed while the visit is booked and has not started.

Every text answer is safety-checked on its own before saving. The response is `{ save, crisis, support, emergency, followUp }`:

| Field | Meaning |
| --- | --- |
| `save` | Whether the answers were stored |
| `crisis` | Self-harm wording. Nothing stored; show the support message |
| `support` | The second layer flagged an answer. Nothing stored; show the support message |
| `emergency` | Show only the emergency advice |
| `followUp` | Signs to ask about. Nothing stored until the request is sent again with `followUp` |

Errors: `INVALID_INPUT`, `NOT_SIGNED_IN`, `WRONG_ROLE`, `NOT_FOUND`, `NOT_EDITABLE`.

## PUT /appointments/:id/notes

The visit's doctor. `{ "note": "1 to 4000 characters", "followUpDate": "YYYY-MM-DD, optional" }`. Saving again replaces the note. Errors: `INVALID_INPUT`, `NOT_SIGNED_IN`, `WRONG_ROLE`, `NOT_FOUND`.

## POST /appointments/:id/complete

The visit's doctor, from the visit's day in Pakistan. Errors: `NOT_SIGNED_IN`, `WRONG_ROLE`, `NOT_FOUND`, `NOT_COMPLETABLE`, `TOO_EARLY` (409).

## PUT /appointments/:id/rating

Patient. `{ "stars": 1 }` to `{ "stars": 5 }`, a whole number. Only for the caller's own completed visit. Sending again changes the rating. Answers `{ "data": { "id": "uuid", "stars": 5 } }`.

Errors: `INVALID_INPUT`, `NOT_SIGNED_IN`, `WRONG_ROLE`, `NOT_FOUND`, `NOT_COMPLETED`.

## GET /admin/doctors

Admin. Every doctor, by name: `id`, `nameEn`, `nameUr`, `qualifications`, `experienceYears`, `feePkr`, `gender`, `status` (`pending`, `approved`, `rejected`), `isDemo`, `specialty`, `clinic`, `licenceNo`, `approvedAt`, `approvedByName` (the last three may be `null`).

Errors: `NOT_SIGNED_IN`, `WRONG_ROLE`.

## PATCH /admin/doctors/:id

Admin. `{ "status": "approved" }` or `{ "status": "rejected" }`. A rejected doctor is not listed and takes no new bookings; existing visits stay. The database records who approved and logs each change of status.

Errors: `INVALID_INPUT`, `NOT_SIGNED_IN`, `WRONG_ROLE`, `NOT_FOUND`.
