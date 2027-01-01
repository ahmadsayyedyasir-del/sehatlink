# Progress

Status words: Planned, In development, Implemented, Tested, Verified.

## Step 1 of 6: project foundation

| Part | Status |
| --- | --- |
| Next.js app, packages and config files | Implemented |
| Migrations 0001 and 0002 | Verified. Applied to Supabase. 62 of 62 developer tests passed on a separate PostgreSQL 16 database. |
| Database tests | Verified. `npm run test:db`: 24 of 24 passed on the Supabase project, and no test rows were left. |
| Seed script | Verified. Run twice on Supabase: 10 specialties, 6 clinics, 30 doctors (29 approved, 1 pending), 5 demo users. A booking and an approval survived a second run. |
| Urdu/English, layout, base components | Verified. One translation file per feature. Loading and error screens seen in both languages. `Select` is built but no screen uses it yet. |
| Sign-up, sign-in, proxy, role pages, health check | Verified. 169 browser checks passed in both languages at 360 px and 1280 px. The health check with the database down and a session refresh after expiry were not tried. |
