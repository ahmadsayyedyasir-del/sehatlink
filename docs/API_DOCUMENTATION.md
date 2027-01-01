# API

Base path `/api/v1`. JSON only. Only the routes that exist are listed.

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
| `UNEXPECTED` | 500 | Anything else. No details are given |

`GET /health` also answers 500 with `DATABASE_UNAVAILABLE`.

## GET /health

Public. `{ "data": { "app": "ok", "database": "ok" } }`

## GET /doctors

Public. Approved doctors, sorted by next free slot. All parameters are optional, and an empty value means any.

| Parameter | Accepted values |
| --- | --- |
| `specialty` | `general-physician`, `cardiology`, `dermatology`, `gastroenterology`, `orthopedics`, `ent`, `ophthalmology`, `neurology`, `gynecology`, `pediatrics` |
| `area` | `Gulberg`, `Johar Town`, `Model Town`, `DHA`, `Allama Iqbal Town`, `Garden Town` |
| `gender` | `female`, `male` |
| `maxFee` | Whole number of rupees, up to 6 digits |

Each doctor: `id`, `nameEn`, `nameUr`, `qualifications`, `experienceYears`, `feePkr`, `gender`, `isDemo`, `specialty { id, nameEn, nameUr }`, `clinic { nameEn, nameUr, city, area }`, `nextSlot` (time or `null`).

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

Answers 201 with `{ "data": { "id": "uuid" } }`. The symptom check must belong to the patient.

Errors: `NOT_SIGNED_IN`, `WRONG_ROLE`, `INVALID_INPUT`, `NOT_FOUND`, `SLOT_TAKEN`, `TIME_OVERLAP`, `SLOT_IN_PAST`.

## GET /appointments

Patient or doctor: their own visits, in no particular order. Each: `id`, `status` (`booked`, `cancelled`, `completed`, `missed`), `startsAt`, `endsAt`, `patientName` (empty for a doctor on a cancelled visit), `doctor { id, nameEn, nameUr, feePkr, isDemo, specialty, clinic }`.

Errors: `NOT_SIGNED_IN`, `WRONG_ROLE` (admin).

## POST /appointments/:id/cancel

Patient. No body. Answers `{ "data": { "id": "uuid", "status": "cancelled" } }`.

Errors: `NOT_SIGNED_IN`, `WRONG_ROLE`, `NOT_FOUND`, `NOT_CANCELLABLE`.
