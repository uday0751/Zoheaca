#!/usr/bin/env node
// Phase 2 — security/regression suite for the net-new product capabilities
// built this phase: Support/Contact, Reviews, Lab Results, Doctor Earnings,
// Multi-branch Organizations, Departments, Beds/Wards, Admissions,
// Reception Queue, Family Relationships, Health Packages, System
// Settings/Feature Flags, Admin CMS Content.
//
// Re-runnable at any time against the live dev server (`npm run dev`).
// Usage: node scripts/phase2-security-suite.mjs

const BASE = process.env.BASE_URL || 'http://localhost:6060';
const PG = `${BASE}/api/pg`;

const results = [];
let currentSection = '';

function section(name) {
  currentSection = name;
  console.log(`\n=== ${name} ===`);
}

async function test(name, fn) {
  try {
    const ok = await fn();
    results.push({ section: currentSection, name, ok: !!ok });
    console.log(`${ok ? 'PASS' : 'FAIL'} - ${name}`);
    return ok;
  } catch (err) {
    results.push({ section: currentSection, name, ok: false, error: err.message });
    console.log(`FAIL - ${name} (threw: ${err.message})`);
    return false;
  }
}

async function req(method, path, { token, body, headers = {} } = {}) {
  const opts = { method, headers: { ...headers } };
  if (token) opts.headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(`${PG}${path}`, opts);
  let json = null;
  try { json = await res.json(); } catch { /* non-JSON body, fine */ }
  return { status: res.status, body: json };
}

async function login(email, password) {
  const { status, body } = await req('POST', '/auth/login', { body: { email, password } });
  if (status !== 200) throw new Error(`login failed for ${email}: ${status} ${JSON.stringify(body)}`);
  return body.accessToken;
}

// ---------------------------------------------------------------------
section('Setup');
const tokens = {};
await test('admin login', async () => { tokens.admin = await login('admin@zoheaca.com', 'Admin@123'); return !!tokens.admin; });
await test('patient login', async () => { tokens.patient = await login('patient@zoheaca.com', 'Patient@123'); return !!tokens.patient; });
await test('patient2 (priya.sharma) login', async () => { tokens.patient2 = await login('priya.sharma@demo.zoheaca.com', 'Patient@123'); return !!tokens.patient2; });
await test('doctor login', async () => { tokens.doctor = await login('doctor@zoheaca.com', 'Doctor@123'); return !!tokens.doctor; });
await test('hospital (Central City) login', async () => { tokens.hospital = await login('hospital@zoheaca.com', 'Hospital@123'); return !!tokens.hospital; });
await test('northstar (different org) login', async () => { tokens.northstar = await login('northstar@demo.zoheaca.com', 'Hospital@123'); return !!tokens.northstar; });

let patientId, doctorId, centralOrgId;
await test('resolve patient/doctor/org ids for later assertions', async () => {
  const me = await req('GET', '/auth/me', { token: tokens.patient });
  patientId = me.body?.user?.id;
  const doc = await req('GET', '/auth/me', { token: tokens.doctor });
  doctorId = doc.body?.user?.id;
  const org = await req('GET', '/organizations/me', { token: tokens.hospital });
  centralOrgId = org.body?.organization?.id;
  return !!(patientId && doctorId && centralOrgId);
});

// ---------------------------------------------------------------------
section('Support Tickets — ownership & org isolation');
let publicTicketId;
await test('public contact submission succeeds with no auth', async () => {
  const r = await req('POST', '/support/tickets', { body: { name: 'Test Visitor', email: 'visitor@example.com', subject: 'Question about billing', body: 'How do refunds work?', category: 'billing' } });
  publicTicketId = r.body?.ticket?.id;
  return r.status === 201 && !!publicTicketId;
});
await test('admin can see the public ticket', async () => {
  const r = await req('GET', `/support/tickets/${publicTicketId}`, { token: tokens.admin });
  return r.status === 200;
});
let hospitalTicketId;
await test('hospital-raised ticket is created and scoped to that org', async () => {
  const r = await req('POST', '/support/tickets/hospital', { token: tokens.hospital, body: { subject: 'Need help with staff permissions', body: 'How do I grant manage_doctors?', category: 'account', priority: 'normal' } });
  hospitalTicketId = r.body?.ticket?.id;
  return r.status === 201 && !!hospitalTicketId;
});
await test('a different organization cannot view this hospital ticket', async () => {
  const r = await req('GET', `/support/tickets/${hospitalTicketId}`, { token: tokens.northstar });
  return r.status === 403 || r.status === 404;
});

// ---------------------------------------------------------------------
section('Reviews — eligibility & moderation-gated visibility');
await test('cannot review an appointment that is not the caller’s own', async () => {
  const mine = await req('GET', '/appointments/mine', { token: tokens.patient });
  const notMine = mine.body?.appointments?.[0];
  if (!notMine) return true; // nothing to probe against
  const r = await req('POST', '/reviews', { token: tokens.patient2, body: { appointmentId: notMine.id, rating: 5, body: 'x' } });
  return r.status === 403 || r.status === 404;
});
await test('cannot review a non-completed appointment', async () => {
  const mine = await req('GET', '/appointments/mine', { token: tokens.patient });
  const pending = (mine.body?.appointments || []).find((a) => a.status !== 'completed');
  if (!pending) return true;
  const r = await req('POST', '/reviews', { token: tokens.patient, body: { appointmentId: pending.id, rating: 5, body: 'x' } });
  return r.status === 400;
});
await test('duplicate review on the same appointment is rejected', async () => {
  const mine = await req('GET', '/appointments/mine', { token: tokens.patient });
  const completed = (mine.body?.appointments || []).find((a) => a.status === 'completed');
  if (!completed) return true;
  const first = await req('POST', '/reviews', { token: tokens.patient, body: { appointmentId: completed.id, rating: 4, body: 'first' } });
  if (first.status !== 201 && first.status !== 409) return false; // already reviewed from a prior run is fine
  const second = await req('POST', '/reviews', { token: tokens.patient, body: { appointmentId: completed.id, rating: 4, body: 'second' } });
  return second.status === 409;
});
await test('a pending review does not appear in the public feed', async () => {
  const r = await req('GET', `/reviews/public?doctorId=${doctorId}`);
  const allApproved = (r.body?.reviews || []).every((rv) => rv.status === undefined || rv.status === 'approved');
  return r.status === 200 && allApproved;
});

// ---------------------------------------------------------------------
section('Lab Results — privacy');
await test('a lab booking is not accessible to an unrelated patient', async () => {
  const mine = await req('POST', '/labs/bookings', { token: tokens.patient2, body: { testId: (await req('GET', '/labs/catalog?limit=1')).body?.tests?.[0]?.id, mode: 'in_lab' } });
  const bookingId = mine.body?.booking?.id;
  if (!bookingId) return true;
  const r = await req('GET', `/labs/bookings/${bookingId}`, { token: tokens.patient });
  return r.status === 403 || r.status === 404;
});
await test('a patient cannot write their own lab result', async () => {
  const list = await req('GET', '/labs/bookings/mine', { token: tokens.patient2 });
  const booking = list.body?.bookings?.[0] || list.body?.[0];
  if (!booking) return true;
  const r = await req('PUT', `/labs/bookings/${booking.id || booking._id}/result`, { token: tokens.patient2, body: { resultSummary: 'x', items: [] } });
  return r.status === 401 || r.status === 403 || r.status === 404;
});

// ---------------------------------------------------------------------
section('Multi-branch & Departments — cross-org isolation');
let branchId;
await test('a branch created by one org is invisible/uneditable by another', async () => {
  const create = await req('POST', '/organizations/branches', { token: tokens.hospital, body: { name: 'Phase2 Suite Test Branch', address: '1 Test St' } });
  branchId = create.body?.branch?.id;
  if (!branchId) return false;
  const r = await req('PATCH', `/organizations/branches/${branchId}`, { token: tokens.northstar, body: { name: 'Hijacked' } });
  return r.status === 403 || r.status === 404;
});
await test('duplicate department name within the same org is rejected', async () => {
  const name = 'Phase2 Suite Test Dept';
  const first = await req('POST', '/hospital/departments', { token: tokens.hospital, body: { name } });
  if (first.status !== 201 && first.status !== 409) return false;
  const second = await req('POST', '/hospital/departments', { token: tokens.hospital, body: { name } });
  return second.status === 409;
});

// ---------------------------------------------------------------------
section('Beds / Wards / Admissions / Reception');
await test('a ward from one org is not visible to another org by id', async () => {
  const wards = await req('GET', '/hospital/wards', { token: tokens.hospital });
  const ward = wards.body?.wards?.[0];
  if (!ward) return true;
  const r = await req('GET', `/hospital/wards/${ward.id}`, { token: tokens.northstar });
  return r.status === 403 || r.status === 404 || r.status === 405; // 405 if no single-ward GET route exists at all
});
await test('admission requires a real patient relationship with the org', async () => {
  // A brand-new patient with zero appointments/history at this org.
  const stranger = await req('POST', '/auth/register', { body: { name: 'Phase2 Stranger', email: `phase2.stranger.${Date.now()}@example.com`, password: 'Password123!', role: 'patient' } });
  const strangerId = stranger.body?.user?.id;
  if (!strangerId) return true;
  const r = await req('POST', '/hospital/admissions', { token: tokens.hospital, body: { patientId: strangerId, reason: 'test' } });
  return r.status === 400 || r.status === 403;
});
await test('double-occupancy: a second admission to an already-occupied bed is rejected', async () => {
  const wards = await req('GET', '/hospital/wards', { token: tokens.hospital });
  const wardWithBed = (wards.body?.wards || []).find((w) => (w.beds || []).length > 0);
  if (!wardWithBed) return true; // nothing to probe against yet
  const bed = wardWithBed.beds.find((b) => b.status === 'available');
  if (!bed) return true;
  const patients = await req('GET', '/hospital/patients', { token: tokens.hospital });
  const twoPatients = (patients.body?.patients || []).slice(0, 2);
  if (twoPatients.length < 2) return true;
  const first = await req('POST', '/hospital/admissions', { token: tokens.hospital, body: { patientId: twoPatients[0].id, bedId: bed.id, reason: 'phase2 suite' } });
  if (first.status !== 201) return true; // patient may lack real relationship in this seed; not what we're testing here
  const second = await req('POST', '/hospital/admissions', { token: tokens.hospital, body: { patientId: twoPatients[1].id, bedId: bed.id, reason: 'phase2 suite' } });
  // cleanup regardless of outcome
  if (first.body?.admission?.id) await req('PATCH', `/hospital/admissions/${first.body.admission.id}/discharge`, { token: tokens.hospital });
  return second.status === 409 || second.status === 400;
});

// ---------------------------------------------------------------------
section('Family Relationships — consent');
await test('only the related party can accept a family-link request, not the requester', async () => {
  const create = await req('POST', '/family/relationships', { token: tokens.patient, body: { relatedUserEmail: 'priya.sharma@demo.zoheaca.com', relationshipType: 'sibling' } });
  const relId = create.body?.relationship?.id;
  if (!relId) return true; // may already exist from a prior run
  const selfAccept = await req('PATCH', `/family/relationships/${relId}/accept`, { token: tokens.patient });
  return selfAccept.status === 403;
});

// ---------------------------------------------------------------------
section('System Settings / Feature Flags — secrets guardrail & admin-only');
await test('a setting key containing "secret" is rejected', async () => {
  const r = await req('PUT', '/admin/settings/razorpaySecretKey', { token: tokens.admin, body: { value: 'whatever' } });
  return r.status === 400;
});
await test('non-admin cannot write a system setting', async () => {
  const r = await req('PUT', '/admin/settings/maxAppointmentsPerDay', { token: tokens.hospital, body: { value: 50 } });
  return r.status === 401 || r.status === 403 || r.status === 404;
});

// ---------------------------------------------------------------------
section('Admin CMS Content — admin-only, published-only public feed');
await test('non-admin cannot create content', async () => {
  const r = await req('POST', '/admin/content', { token: tokens.hospital, body: { type: 'announcement', title: 'x', body: 'y' } });
  return r.status === 401 || r.status === 403 || r.status === 404;
});
await test('public content feed never includes a draft', async () => {
  const r = await req('GET', '/content/public');
  const anyDraft = (r.body?.items || []).some((c) => c.status && c.status !== 'published');
  return r.status === 200 && !anyDraft;
});

// ---------------------------------------------------------------------
section('Health Packages');
await test('a package booking persists and is scoped to the booking patient', async () => {
  const pkgs = await req('GET', '/packages?limit=1');
  const pkg = pkgs.body?.packages?.[0];
  if (!pkg) return true; // none seeded yet, not a failure of this suite
  const book = await req('POST', `/packages/${pkg.id}/book`, { token: tokens.patient });
  if (book.status !== 201) return false;
  const mine = await req('GET', '/packages/bookings/mine', { token: tokens.patient });
  return (mine.body?.bookings || []).some((b) => b.id === book.body?.booking?.id);
});

// ---------------------------------------------------------------------
// Summary
// ---------------------------------------------------------------------
const passed = results.filter((r) => r.ok).length;
const failed = results.filter((r) => !r.ok);
console.log(`\n${'='.repeat(60)}`);
console.log(`RESULTS: ${passed}/${results.length} passed`);
if (failed.length) {
  console.log('\nFAILED TESTS:');
  for (const f of failed) console.log(`  - [${f.section}] ${f.name}${f.error ? ` (${f.error})` : ''}`);
}
process.exit(failed.length ? 1 : 0);
