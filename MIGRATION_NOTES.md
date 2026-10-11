# Mongo → PostgreSQL Production Cutover

## Status

As of this cutover, **PostgreSQL (`/api/pg/*`) is the operational source of
truth** for every authenticated portal (Patient, Doctor, Hospital/Clinic,
Admin). The Mongo-backed `/api/*` surface (`backend/src/controllers`,
`backend/src/routes`, `backend/src/models`) is **untouched and still
running** — kept alive specifically so the rollback below is possible — but
no authenticated portal page calls it anymore.

## What changed

- `frontend/src/api/client.js` — the app's one API client. Its `baseURL`
  now points at `${VITE_API_URL}/pg` (PostgreSQL) instead of
  `${VITE_API_URL}` (Mongo). Session token/user are still stored under the
  same `localStorage` keys (`token`, `user`) every page already used, so no
  page needed to change how it reads the session.
- `frontend/src/api/pgClient.js` — now a thin re-export of `client.js`, kept
  only so `adminPg.js` (Phase 11 admin work) and anything else written
  against the old dual-client setup keeps working unchanged.
- `frontend/src/features/auth/authSlice.js` — `login`/`register`/`updateMe`
  now call the PostgreSQL endpoints (response shape `{accessToken, user}`
  normalized to `{token, user}` so every existing consumer of
  `state.auth.token`/`.user` is unaffected). Added `logoutAsync` (calls the
  real `POST /auth/logout` to revoke the server-side session, then clears
  local state) — the 5 layout files that used to dispatch a purely local
  `logout()` now dispatch `logoutAsync()` instead.
- `frontend/src/routes/ProtectedRoute.jsx` — removed a real, no-token-check
  authentication bypass that existed for all three dedicated portal ports
  (5174 doctor / 5175 hospital / 5176 admin) *before* this cutover. Every
  port now goes through the same session/role check.
- `backend/src/pg/controllers/authController.js` — added `updateMe` (self
  name/phone edit, mirrors the Mongo endpoint it replaces) and broadened
  `safeUser()` to return the same shape Mongo did (adds phone,
  accountStatus, accessRestrictions, risk fields, location fields,
  lastLoginAt, loginCount, createdAt — all non-sensitive, never
  passwordHash) so pages reading any of those fields off `state.auth.user`
  keep working.
- `backend/src/pg/controllers/appointmentController.js` — added
  `upsertInvoice`/`getInvoice` (`PUT`/`GET /appointments/:id/invoice`), the
  doctor-facing counterpart to a patient's real Razorpay payment flow. This
  replaces Mongo's embedded `appointment.invoice` — **with one deliberate,
  permanent behavior change**: a doctor can no longer manually set an
  invoice to `'paid'`. Only a cryptographically-verified Razorpay
  callback/webhook can do that (`reconcilePaymentPaid`), exactly the rule
  Phase 10 of this migration already enforces everywhere else in the
  payment system. Attempting it returns `400` with a clear message instead
  of either succeeding or crashing.
- `frontend/src/api/appointments.js`, `doctors.js`, `patients.js`,
  `notifications.js` — cut over to PostgreSQL (Doctor portal). Every object
  handed back to a page includes an aliased `_id` field (`_id: obj.id`,
  including on nested objects the pages read `._id` off) so the Doctor
  portal's existing pages — which read Mongo's `_id` convention directly —
  needed zero changes themselves.
- `frontend/src/api/hospital.js` — cut over to PostgreSQL (Hospital
  portal), same `_id`-aliasing approach.
- `backend/src/pg/controllers/hospitalController.js` — `listHospitalAppointments`
  gained optional `department` (matched against the assigned doctor's real
  `DoctorProfile.specialty`, case-insensitive/partial since specialty is
  free text) and `type` (exact match against the `clinic`/`video`/
  `home_visit` enum) query filters, so the Hospital Appointments console's
  existing department/mode dropdowns keep working against real data.
- `frontend/src/pages/hospital/HospitalDoctors.jsx`,
  `DoctorDetail.jsx`, `AssignDoctorDialog.jsx`, `HospitalAppointments.jsx`
  and `frontend/src/pages/doctor/DoctorPatients.jsx`,
  `DoctorAppointments.jsx` — removed a pre-existing anti-pattern where a
  successful-but-empty (or failed) real API call silently substituted
  fabricated demo data (patients, appointments, doctor rosters), including
  two cases (`DoctorPatients.jsx`, `DoctorAppointments.jsx`) that
  permanently mixed fake rows into otherwise-real results even on success.
  All six now show an honest loading/empty/error state and never display
  data that didn't come from the real backend. `HospitalAppointments.jsx`'s
  hospital-staff-initiated "Book Appointment" action, which has no
  PostgreSQL equivalent (booking is patient-initiated via slot selection),
  now says so explicitly instead of fabricating a fake booking.
- `backend/.env.example`, `frontend/.env.example` — comments updated to
  reflect that PostgreSQL is now live, not "not yet wired in."
- **Not changed:** the Patient portal's own pages (all mock-data-driven
  before this cutover and still are — there was nothing there calling a
  real backend to cut over) except for one shared component,
  `components/NotificationBell.jsx` (used by `PatientLayout.jsx`), which
  does call the real `GET /notifications/unread-count` endpoint and is
  covered by the `notifications.js` cutover above.

## Rollback procedure

Because Mongo's backend code was never modified, deleted, or stopped, and
because every cutover change on the frontend is isolated to the API
service layer (never a page component), rollback is a pure revert of that
service layer — no backend changes, no data migration, no Mongo restart
needed.

1. **Stop new sessions immediately if needed**: nothing to do on the
   backend — both APIs are already running side by side.
2. **Revert the frontend API layer** to the pre-cutover commit/version:
   - `frontend/src/api/client.js`
   - `frontend/src/api/pgClient.js`
   - `frontend/src/features/auth/authSlice.js`
   - `frontend/src/routes/ProtectedRoute.jsx` (only if you also want the
     old port-bypass back — you should NOT; that was a real bug fixed as
     part of this cutover, unrelated to which backend is active. Reverting
     it is not required for a Mongo rollback.)
   - `frontend/src/api/appointments.js`, `doctors.js`, `patients.js`,
     `notifications.js`, `hospital.js`
   - `frontend/src/pages/doctor/AppointmentDetailDrawer.jsx` (document
     viewing switched from a public `<a href>` to an authenticated blob
     fetch — reverting this file alone would break document viewing
     against Mongo, since Mongo's attachments are served differently; only
     revert it together with the api/*.js files above)
   - The dummy-fallback removals in `HospitalDoctors.jsx`, `DoctorDetail.jsx`,
     `AssignDoctorDialog.jsx`, `HospitalAppointments.jsx`,
     `DoctorPatients.jsx`, `DoctorAppointments.jsx` are safe to leave in
     place even on a Mongo rollback — they only removed fabricated-data
     fallbacks and added honest error states; reverting them is optional,
     not required for correctness. `backend/src/pg/controllers/hospitalController.js`'s
     department/type filters are additive and harmless to leave as-is.
   - The 5 layout files' `logout()`/`logoutAsync()` call sites (cosmetic —
     `logoutAsync()` degrades gracefully even against Mongo, since the
     extra `POST /auth/logout` call simply 404s/fails silently and local
     state still clears; reverting is optional, not required for
     correctness).

   If this was committed as one cutover commit, `git revert <that-sha>`
   does this in one step. If still uncommitted, `git checkout --
   <the files above>` restores the pre-cutover working tree instantly.
3. **Rebuild/redeploy the frontend** with the reverted API layer.
4. **No backend action required** — Mongo's `/api/*` never stopped serving
   requests throughout.

### What a rollback does *not* undo

Any user who registered, or any data created (appointments, documents,
payments, messages, WhatsApp activity, admin actions), **through
PostgreSQL** during the live cutover period has no corresponding record in
Mongo. Rolling back the frontend restores the old Mongo-backed experience
and Mongo's own data exactly as it was, but does not retroactively copy
Postgres-era writes back into Mongo. If a rollback happens, that gap needs
an explicit, deliberate decision (accept the data loss for the affected
window, or write a one-off backfill script) — it is not automatic and
should not be assumed away.

## When it's safe to decommission Mongo

Not yet, and not on any fixed timer. Recommended minimum bar before even
considering it:

- PostgreSQL has been the live backend through at least one full real
  usage cycle for every portal (patient booking + payment, doctor
  consultation + invoice, hospital staff triage, admin oversight) with no
  critical issue.
- The rollback procedure above has been rehearsed at least once, for real,
  not just read.
- Nothing in `backend/src/` (Mongo) is still receiving traffic — confirm
  via server logs/access logs over a real observation window, not just a
  one-time grep of the frontend source.

Until then, Mongo stays exactly as it is: running, untouched, unreferenced
by the live frontend, and available as an immediate rollback target.
