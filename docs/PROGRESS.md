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
| Doctor's own screens | Planned |
