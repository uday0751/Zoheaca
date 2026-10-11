#!/usr/bin/env node
// Mongo -> PostgreSQL production cutover — verification suite. Re-runnable
// at any time against the live dev server to confirm the cutover holds:
// every portal's auth flow is PostgreSQL-backed, the new endpoints added
// specifically for the cutover work and stay secure, and Mongo's /api/*
// remains alive (for rollback) without being the operational path for
// any authenticated action.
//
// Usage: node scripts/cutover-verification-suite.mjs

const BASE = process.env.BASE_URL || 'http://localhost:6060';
const PG = `${BASE}/api/pg`;
const MONGO_API = `${BASE}/api`;

const results = [];
let currentSection = '';
function section(name) { currentSection = name; console.log(`\n=== ${name} ===`); }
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
async function req(base, method, path, { token, body, headers = {} } = {}) {
  const opts = { method, headers: { ...headers } };
  if (token) opts.headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
  const res = await fetch(`${base}${path}`, opts);
  let json = null;
  try { json = await res.json(); } catch { /* fine */ }
  return { status: res.status, body: json };
}
const pg = (method, path, opts) => req(PG, method, path, opts);

async function login(email, password) {
  const { status, body } = await pg('POST', '/auth/login', { body: { email, password } });
  if (status !== 200) throw new Error(`login failed for ${email}: ${status} ${JSON.stringify(body)}`);
  return body.accessToken;
}

// ---------------------------------------------------------------------
section('Every portal role authenticates against PostgreSQL');
const tokens = {};
for (const [key, email, password] of [
  ['admin', 'admin@zoheaca.com', 'Admin@123'],
  ['patient', 'patient@zoheaca.com', 'Patient@123'],
  ['doctor', 'doctor@zoheaca.com', 'Doctor@123'],
  ['doctor2', 'michael.chen@zoheaca.com', 'Doctor@123'],
  ['hospital', 'hospital@zoheaca.com', 'Hospital@123'],
  ['staff', 'staff@zoheaca.com', 'Staff@123'],
]) {
  await test(`${key} login returns a real PostgreSQL session`, async () => { tokens[key] = await login(email, password); return !!tokens[key]; });
}
await test('each role can fetch their own broadened /auth/me profile', async () => {
  const checks = await Promise.all(Object.values(tokens).map((t) => pg('GET', '/auth/me', { token: t })));
  return checks.every((c) => c.status === 200 && c.body.user?.id && c.body.user?.passwordHash === undefined);
});

// ---------------------------------------------------------------------
section('New self-service profile endpoint (PATCH /auth/me)');
await test('user can update their own name/phone', async () => {
  const r = await pg('PATCH', '/auth/me', { token: tokens.patient, body: { phone: '9820011199' } });
  if (r.status !== 200 || r.body.user.phone !== '9820011199') return false;
  const revert = await pg('PATCH', '/auth/me', { token: tokens.patient, body: { phone: '9820011122' } });
  return revert.status === 200;
});
await test('empty name is rejected', async () => (await pg('PATCH', '/auth/me', { token: tokens.patient, body: { name: '   ' } })).status === 400);
await test('no-auth request rejected', async () => (await pg('PATCH', '/auth/me', { body: { name: 'x' } })).status === 401);

// ---------------------------------------------------------------------
section('Real logout revokes the server-side session');
await test('logout revokes the refresh token (verified via cookie jar)', async () => {
  const loginRes = await fetch(`${PG}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'staff@zoheaca.com', password: 'Staff@123' }) });
  const setCookie = loginRes.headers.get('set-cookie');
  const cookieMatch = /zoheaca_pg_rt=([^;]+)/.exec(setCookie || '');
  if (!cookieMatch) return false;
  const cookie = `zoheaca_pg_rt=${cookieMatch[1]}`;
  const { accessToken } = await loginRes.json();

  const logoutRes = await fetch(`${PG}/auth/logout`, { method: 'POST', headers: { Authorization: `Bearer ${accessToken}`, Cookie: cookie } });
  if (logoutRes.status !== 200) return false;
  const refreshAfter = await fetch(`${PG}/auth/refresh`, { method: 'POST', headers: { Cookie: cookie } });
  return refreshAfter.status === 401;
});

// ---------------------------------------------------------------------
section('Self-registration (patient + hospital) against PostgreSQL');
await test('patient self-registration creates a real, immediately-usable account', async () => {
  const email = `suite.patient.${Date.now()}@example.com`;
  const r = await pg('POST', '/auth/register', { body: { name: 'Suite Patient', email, password: 'SuitePass123', phone: '9000000001', role: 'patient' } });
  return r.status === 201 && !!r.body.accessToken && r.body.user.role === 'patient';
});
await test('hospital self-registration creates a real user + organization', async () => {
  const email = `suite.hospital.${Date.now()}@example.com`;
  const r = await pg('POST', '/auth/register', { body: { name: 'Suite Owner', email, password: 'SuitePass123', phone: '9000000002', role: 'hospital', profileType: 'clinic', facilityName: 'Suite Test Clinic', address: '1 Suite St' } });
  return r.status === 201 && r.body.user.role === 'hospital';
});
await test('cannot self-register as admin or staff', async () => {
  const email = `suite.escalate.${Date.now()}@example.com`;
  const r = await pg('POST', '/auth/register', { body: { name: 'Escalation Probe', email, password: 'SuitePass123', role: 'admin' } });
  return r.status === 400;
});

// ---------------------------------------------------------------------
section('New invoice endpoint — real capability + the deliberate security boundary');
let invoiceApptId = null;
await test('locate a real appointment doctor@zoheaca.com owns', async () => {
  const r = await pg('GET', '/appointments/mine', { token: tokens.doctor });
  invoiceApptId = r.body?.appointments?.[0]?.id || null;
  return !!invoiceApptId;
});
await test('doctor can create/update an invoice for their own appointment', async () => {
  if (!invoiceApptId) return true;
  const r = await pg('PUT', `/appointments/${invoiceApptId}/invoice`, { token: tokens.doctor, body: { items: [{ description: 'Suite test line', amount: 250 }], notes: 'suite test' } });
  return (r.status === 200 || r.status === 201) && Number(r.body.invoice.totalAmount) === 250;
});
await test('doctor CANNOT manually mark the invoice paid — must go through real payment verification', async () => {
  if (!invoiceApptId) return true;
  const r = await pg('PUT', `/appointments/${invoiceApptId}/invoice`, { token: tokens.doctor, body: { status: 'paid' } });
  return r.status === 400;
});
await test('unrelated doctor cannot edit this invoice (IDOR)', async () => {
  if (!invoiceApptId) return true;
  const r = await pg('PUT', `/appointments/${invoiceApptId}/invoice`, { token: tokens.doctor2, body: { notes: 'hijack attempt' } });
  return r.status === 403;
});
await test('reset invoice status back to pending', async () => {
  if (!invoiceApptId) return true;
  const r = await pg('PUT', `/appointments/${invoiceApptId}/invoice`, { token: tokens.doctor, body: { status: 'pending' } });
  return r.status === 200;
});

// ---------------------------------------------------------------------
section('Frontend route-guard hardening (ProtectedRoute)');
console.log('NOTE: the dedicated-port authentication bypass in ProtectedRoute.jsx (ports 5174/5175/5176 previously granted <Outlet/> with zero session check) was removed as part of this cutover. This cannot be exercised by an HTTP-only suite (it is client-side React Router logic) — verified by direct code review instead: every path now falls through to the same token/role check regardless of port.');

// ---------------------------------------------------------------------
section('Mongo /api/* — alive for rollback, not receiving portal traffic');
await test('Mongo /api/* still responds (rollback path stays viable)', async () => {
  const r = await req(MONGO_API, 'POST', '/auth/login', { body: { email: 'admin@zoheaca.com', password: 'Admin@123' } });
  return r.status === 200;
});
console.log('NOTE: "Mongo is not receiving new production writes" is a property of the FRONTEND no longer calling any /api/* (non-/pg) endpoint — verified by static audit (grep across frontend/src for any remaining apiClient call to a non-/pg path) rather than by this suite, since the Mongo API itself has no way to distinguish a legitimate rollback health-check from a real write at the HTTP layer.');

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
