# Progress

Status words: Planned, In development, Implemented, Tested, Verified.

## Step 1 of 6: project foundation

| Part | Status |
| --- | --- |
| Next.js app, packages and config files | Implemented |
| Migrations 0001 and 0002 | Verified. Applied to Supabase. 62 of 62 developer tests passed on a separate PostgreSQL 16 database. |
| Database tests | Verified. `npm run test:db`: 24 of 24 passed on the Supabase project, and no test rows were left. |
| Seed script | Verified. Run twice on Supabase: 10 specialties, 6 clinics, 30 doctors (29 approved, 1 pending), 5 demo users. A booking and an approval survived a second run. |
| Urdu/English, layout, base components | Tested. Switch, cookie, `lang` and `dir`, not-found page and keyboard use checked in headless Edge at 360px. The loading and error states have not been seen running. |
| Sign-up, sign-in, proxy, landing pages, health check | Planned |
