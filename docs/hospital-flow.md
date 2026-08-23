# Platform Roles & Appointment Flow

> Source of truth for the account model and appointment routing. Update this
> file whenever a new architectural detail is confirmed — this doc should
> always reflect the current intended design, not just what's coded so far.

## Roles

| Role       | Onboarding                                                        | Notes |
|------------|---------------------------------------------------------------------|-------|
| `patient`  | Self-registers / self-onboards on the platform                     | Fully independent. Explores doctors, searches/filters (by disease, specialty, etc.), initiates appointment requests. |
| `hospital` | Self-registers as an organization; chooses a **profile type**: `hospital` or `clinic` | The org's own login. Owns doctors, staff, appointment inbox. |
| `staff`    | **Created by the hospital/clinic**, not self-registered             | Employees the hospital provisions credentials for (receptionist, and other coordination/ops roles to come). Handle coordinating with doctors, managing appointments, and other operational tasks the hospital delegates. |
| `doctor`   | **Created by the hospital/clinic**, not self-registered             | ⚠️ Architecture change — see below. A doctor has **no independent account**. Every doctor must be associated with exactly one hospital/clinic. They log in with credentials the hospital/clinic issued them. |
| `admin`    | Provisioned internally (dev/ops team), not self-registered          | Root/platform-level access — not scoped to any single hospital. Used to monitor platform health, investigate issues, and manage/scale the SaaS itself. Not part of the hospital/doctor/patient appointment flow at all. |

### Hospital vs Clinic

Same account type, same functionality, same data model — `hospital` vs
`clinic` is just a **profile-type label** chosen at onboarding. This is how
an individual doctor who wants to "go independent" and run their own
practice is modeled: they onboard as a `hospital`-role account with
`profileType: clinic`, and then create themselves (or another doctor) as a
doctor under that clinic. There is no separate "independent doctor" account
type — a solo practice is just a clinic with one doctor and possibly no
other staff.

### ✅ Implemented (2026-08-06)

The gap above has been closed:

- `POST /api/auth/register` only accepts `role: 'patient'` or `role:
  'hospital'` (with `profileType`, `facilityName`, `address`). Doctor
  self-registration is rejected with a 400.
- `POST /api/hospital/doctors` (hospital/staff with `manage_doctors`
  permission) creates the doctor's `User` + `DoctorProfile` in one call,
  `hospital` set from the acting hospital. Doctor logs in normally via
  `/api/auth/login` afterwards.
- `POST /api/hospital/staff` (hospital/staff with `manage_staff`
  permission) creates staff `User` + `StaffProfile` the same way.
- `DoctorProfile.hospital` is now a required ref.
- `frontend/src/pages/auth/Register.jsx` only offers Patient / Hospital
  &nbsp;/&nbsp;Clinic signup. `frontend/src/pages/hospital/HospitalDoctors.jsx`
  and `HospitalStaff.jsx` are the create/list UIs for the above.

Verified end-to-end against a live Mongo instance: doctor self-signup
rejected → hospital creates doctor → doctor logs in with those credentials
→ patient books a tagged appointment → hospital cannot reassign it, only
accept/reject/block → doctor's queue stays empty until hospital accepts →
untagged booking → hospital assigns then accepts → staff without
`manage_doctors` gets 403 creating a doctor.

## Appointment Flow

```
Patient searches/filters doctors (by disease, specialty, etc.)
        │
        ▼
Patient initiates an appointment request
        │
   ┌────┴─────────────────────────┐
   │                               │
Doctor tagged                 Doctor NOT tagged
(patient picked a              (patient just described
 specific doctor)                the problem/need)
   │                               │
   ▼                               ▼
Request → that doctor's       Request → hospital inbox,
hospital/clinic inbox          unassigned
   │                               │
   ▼                               ▼
Hospital/staff may ONLY:      Hospital/staff may:
 • Accept                      • Tag/assign any available
 • Reject                        doctor matching the
 • Block                         problem, THEN accept
                                • Reject
   (no reassignment —           • Block
    request was for that
    specific doctor)
   │                               │
   └───────────────┬───────────────┘
                    ▼
          Appointment status: confirmed
                    │
                    ▼
        Patient notified with confirmed
           doctor + date/time slot
                    │
                    ▼
        Appointment enters the assigned
        doctor's own queue (doctor portal,
        credentials issued by the hospital)
```

Key distinction from the earlier draft of this doc: when a doctor **is**
tagged, the hospital's only actions are accept / reject / block — it cannot
reassign to a different doctor, since the patient specifically requested
that clinician.

### Status model (superset of existing `Appointment.status`)

- `pending` — sitting in hospital inbox, not yet actioned
- `assigned` — (unassigned-doctor case only) hospital picked a doctor, awaiting hospital's own accept step
- `confirmed` — accepted by hospital, patient notified, now visible to the doctor
- `rejected` — hospital declined the request
- `blocked` — hospital blocked this patient/request (abuse, no-show history, etc.)
- `completed` / `cancelled` — unchanged, doctor-side lifecycle continues as today

### Data model (implemented)

- `HospitalProfile` — `user` (role `hospital`), `profileType` (`hospital` | `clinic`), `name`, `address`, `departments`, `bedCapacity`, `verified`. `backend/src/models/HospitalProfile.js`.
- `StaffProfile` — `user` (role `staff`), `hospital` ref (required), `staffRole` enum (`receptionist` | `coordinator` | `manager` | `nurse`), `permissions` (subset of `assign_doctor`, `accept_appointment`, `reject_appointment`, `block_appointment`, `manage_staff`, `manage_doctors`). `backend/src/models/StaffProfile.js`.
- `DoctorProfile.hospital` — required ref linking a doctor to its owning hospital/clinic.
- `Appointment.hospital` — required ref, set when the appointment is routed through a hospital.
- `Appointment.requestedDoctor` (only set in the tagged-doctor path) vs `Appointment.doctor` (assigned, nullable until the hospital picks one for an untagged request).
- `Appointment.status` enum: `pending | assigned | confirmed | rejected | blocked | completed | cancelled`.
- `ActivityLog` — `hospital` ref, `actor` ref (the acting `User`, owner or staff), `actorName` (snapshotted at write time), `actorRole` (`hospital` | `staff`), `action` enum (`create_doctor` | `create_staff` | `assign_doctor` | `accept_appointment` | `reject_appointment` | `block_appointment`), `description`, `targetType` (`doctor` | `staff` | `appointment`), `targetId`. `backend/src/models/ActivityLog.js`. Written by a `logActivity` helper called from every mutating hospital-controller action.

### API surface (implemented)

- `POST /api/hospital/doctors`, `GET /api/hospital/doctors`
- `POST /api/hospital/staff`, `GET /api/hospital/staff`
- `GET /api/hospital/staff/:id/activity` — activity log entries for one staff member (`actor` = that staff's user id), newest first, capped at 200
- `GET /api/hospital/appointments` (optional `?status=`)
- `PATCH /api/hospital/appointments/:id/assign` `{ doctorId }` — untagged requests only, `pending` → `assigned`
- `PATCH /api/hospital/appointments/:id/accept` — `pending`/`assigned` (with a doctor set) → `confirmed`
- `PATCH /api/hospital/appointments/:id/reject` / `.../block` — `pending`/`assigned` → `rejected`/`blocked`
- All hospital-namespace routes accept `hospital` or `staff` role tokens; each action is further gated by the actor's specific permission (owner accounts have every permission implicitly). See `resolveHospitalActor`/`can` in `backend/src/controllers/hospitalController.js`.
- `POST /api/appointments` now takes `doctorId` (tagged path) **or** `hospitalId` (untagged path) instead of always requiring `doctorId`.
- `GET /api/appointments/mine` for a doctor only returns `confirmed | completed | cancelled` appointments — pending/assigned ones are still sitting in the hospital's inbox and are not the doctor's to act on yet.

### Not yet implemented

- Hospital/clinic own dashboard analytics still uses static demo numbers (`HospitalDashboard.jsx`) — not wired to real appointment/staff counts.
- No UI yet for a patient to book the *untagged* ("any available doctor") path — `FindDoctors.jsx` only offers the tagged-doctor booking modal. The backend supports `hospitalId`-only bookings already.
- No hospital "Facilities" management screen (stubbed as Coming Soon).
- No re-assignment/edit flows for staff permissions after creation (create-only for now).

## Admin role

Platform-level, not hospital-scoped. Used by the internal dev/ops team for:
monitoring system health, investigating issues, and the general SaaS
management/scaling tooling (user management, verification queues, revenue
oversight, etc. — see `docs/project-info.md` for the original admin feature
wishlist). Not part of the patient → hospital → doctor appointment chain at
all.

## Shipped so far

- **Backend**: hospital/clinic self-registration, hospital-creates-doctor
  and hospital-creates-staff endpoints, permission-scoped staff actions,
  hospital-routed appointment booking (tagged and untagged paths), the
  assign/accept/reject/block appointment lifecycle, and doctor-side
  visibility gated to hospital-confirmed appointments. Verified end-to-end
  against a live database (see "Implemented" note above).
- **Frontend**: `frontend/src/pages/hospital/` — `HospitalLayout`,
  `HospitalDashboard` (static "Facility Status" numbers, not yet wired to
  real data), `HospitalAppointments` (live inbox with assign/accept/
  reject/block), `HospitalDoctors` (live list, filter/search) and
  `HospitalStaff` (live create + list). `Register.jsx` now offers Patient /
  Hospital-Clinic signup only.
- **Add Doctor flow (2026-08-06)**: "Add Doctor" on `HospitalDoctors`
  navigates to a dedicated route, `/hospital/doctors/add`
  (`frontend/src/pages/hospital/AddDoctor.jsx`), instead of the old
  slide-over modal. It's a 3-step wizard — Basic Info → Practice Details →
  Review — with a stepper header, a live requirement checklist, and a
  completion meter, styled to the existing dark Zoheaca design tokens.
  Only step 1 (name/email/password/phone/specialty/experienceYears/bio)
  and step 2 (clinicName/clinicAddress/consultationFee/workingHours) map
  to real `DoctorProfile` fields submitted via `createHospitalDoctor`.
  Step 2 also has a document-picker UI (file name/size list) and step 3
  shows a review summary, but neither documents nor a document-storage
  endpoint exist on the backend yet — files stay in-memory for the
  session only and are never uploaded or persisted. On successful submit
  the wizard shows a "Physician Profile Created" success screen with the
  new doctor's login email and the temporary password the hospital typed
  in step 1 (masked by default, reveal/copy actions), since that
  plaintext password only ever exists in this one response — the backend
  stores just the bcrypt hash and never returns it again. "Add Another
  Doctor" resets the wizard; "Go to Directory" returns to
  `/hospital/doctors`.
- **Doctor detail page (2026-08-06)**: clicking a row in `HospitalDoctors`
  navigates to `/hospital/doctors/:id` (`DoctorDetail.jsx`, `id` is the
  `DoctorProfile._id`), rendered inside the same `HospitalLayout` so the
  sidebar and the "Doctors" nav highlight are unchanged. There's no
  single-doctor GET endpoint, so the page calls `listHospitalDoctors()` and
  finds the match client-side, plus `listHospitalAppointments()` to derive
  this doctor's metrics (unique patients, pending/upcoming/completed
  counts) and a "Recent Appointments" list — filtered client-side by
  `appt.doctor._id` / `appt.requestedDoctor._id` matching `doctor.user._id`.
  "Edit Profile" is present but disabled (no doctor-update endpoint exists
  yet). Nothing here fabricates data the backend doesn't have — no
  document vault, no re-shown password, no synthetic rating/shift-roster
  widgets from the Stitch reference design.
- **Demo seed data (2026-08-07)**: `backend/src/seedDemo.js` was
  generalized from a single hardcoded doctor to a `DOCTORS` array — it now
  provisions three fully-fleshed-out doctors under `hospital@zoheaca.com`
  (Central City Clinic): `doctor@zoheaca.com` (General Surgery),
  `emily.watson@zoheaca.com` (Cardiology), `michael.chen@zoheaca.com`
  (Pediatrics), each with a bio, phone, working hours, and a
  randomly-generated appointment history (past/present/future, mixed
  statuses) against the shared demo patient pool — so `DoctorDetail`
  renders fully populated regardless of which one you open. Also fixed a
  bug where generated appointments never set `Appointment.hospital`
  (a required field), which silently made `npm run seed:demo` insert zero
  appointments. Re-run with `npm run seed:demo` (idempotent — clears and
  regenerates appointments for just these three doctors each time). One
  doctor in this hospital's live roster, "asdfasdf", is leftover manual
  test data from exercising the Add Doctor form by hand — intentionally
  left untouched rather than overwritten with fake content.
- **Staff Management page (2026-08-07)**: the sidebar item is now labeled
  "Staff Management" (was "Staff Roles"; still routes to
  `/hospital/staff`, `HospitalStaff.jsx`). Rebuilt as a two-pane
  role-based layout: left column lists the four real `StaffProfile`
  roles (receptionist/coordinator/manager/nurse) as cards with a live
  user count and a distinct-privileges count computed from actual staff
  records; clicking one filters the right panel to that role's roster
  (name, email, phone, permission badges), and each row is clickable
  through to that staff member's detail page. There is no backend
  concept of a reusable "role template" independent of individual staff
  — permissions are granted per staff member at creation time, not
  edited in bulk after the fact — so unlike the Stitch reference this
  page does **not** offer an editable shared-permission grid per role,
  a "Duplicate Role" action, or "Save Changes" on existing staff, since
  none of those are backed by a real endpoint. "Audit Logs" (global) is
  shown but disabled for the same reason — per-staff activity is real
  and lives on the staff detail page instead (below). Role/permission
  constants live in `frontend/src/constants/staffRoles.js`, shared by
  `HospitalStaff`, `AddStaff`, and `StaffDetail`.
- **Demo staff + activity log data (2026-08-07)**: `seedDemo.js` now also
  provisions a `STAFF` array under `hospital@zoheaca.com` — one member per
  role: `staff@zoheaca.com` (Reception Rita, receptionist),
  `carlos.rivera@zoheaca.com` (coordinator), `priya.malhotra@zoheaca.com`
  (manager — the only one with `manage_doctors`/`manage_staff`),
  `nina.brooks@zoheaca.com` (nurse). After generating the appointment
  history, the script backfills matching `ActivityLog` entries so
  `StaffDetail` isn't empty: for each seeded appointment it randomly picks
  a staff member (or falls back to the hospital owner) who actually holds
  the relevant permission and logs an `assign_doctor` (~70% of
  appointments) and/or `accept_appointment` / `reject_appointment` entry
  matching that appointment's final status; separately, every doctor/staff
  member newly created in that run gets a `create_doctor` / `create_staff`
  entry attributed to Priya (the manager persona). Appointment-linked logs
  are cleared and regenerated every run alongside the appointments
  (`ActivityLog.deleteMany({ hospital, targetType: 'appointment' })`);
  creation-event logs are only added for entries the run actually created,
  so re-running `npm run seed:demo` doesn't pile up duplicates.
- **Add Staff wizard + Staff Detail + Activity Log (2026-08-07)**: "Add
  Staff" now navigates to `/hospital/staff/add` (`AddStaff.jsx`) instead
  of opening a modal — a 3-step wizard (Basic Info → Role & Access →
  Review) mirroring `AddDoctor.jsx`'s structure/stepper/checklist, ending
  in the same style of credentials success screen (login email + the
  temporary password typed in step 1, masked with reveal/copy, "shown
  once" — the backend only ever stores the bcrypt hash). "Add Staff" /
  "Add {role}" buttons pass `?role=` so the wizard preselects the role
  being viewed. Clicking a staff row goes to `/hospital/staff/:id`
  (`StaffDetail.jsx`, `id` is `StaffProfile._id`) — profile summary,
  granted permissions, and account info, plus a real **Activity Log**:
  a new `ActivityLog` model (`backend/src/models/ActivityLog.js`) records
  `{ hospital, actor, actorName (snapshotted), actorRole, action,
  description, targetType, targetId }` for `create_doctor`,
  `create_staff`, `assign_doctor`, `accept_appointment`,
  `reject_appointment`, `block_appointment` — every mutating action in
  `hospitalController.js` now calls a `logActivity` helper after
  succeeding (owner-account actions get logged too, not just staff).
  `GET /api/hospital/staff/:id/activity` (gated on `manage_staff`,
  same as the staff list) returns the 200 most recent logs for that
  staff member's user id, newest first — this is how "who did what" is
  answered: filter by actor, not a separate per-staff log table. Stat
  tiles on the detail page (total actions, doctors assigned, accepted,
  rejected/blocked) are derived client-side from that same log list.

See "Not yet implemented" above for what's left.
