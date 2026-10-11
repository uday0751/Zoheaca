// Dry-run-by-default cleanup for seed-created Admin-visible demo records —
// the Admin-portal equivalent of cleanupDemoOperationalData.js's Hospital
// cleanup. Mirrors that script's safety model exactly: read-only unless
// --confirm is passed, every delete strictly scoped, nothing required for
// login ever touched.
//
// Determination (Phase 17): these ARE demo/development seed records, not
// legitimate platform records —
//   - Every row traces to a specific, named array in backend/prisma/seed.js's
//     main() (securityTemplates / auditActions / adminEvents), not to any
//     real admin action.
//   - None of them are required for admin@zoheaca.com to log in or use the
//     Admin Portal — login only needs the User row + password hash, which
//     this script never touches.
//   - They ARE visible in production Admin screens today: SecurityEvent
//     rows in AdminSecurity.jsx, AdminAuditLog rows in
//     AdminActivityCentre.jsx/AdminContent.jsx, and Notification rows in
//     AdminNotifications.jsx / the notification bell / the Dashboard's
//     recent-activity feed.
//   - ensurePgDemoAccounts() (server-boot self-heal, already fixed during
//     the Hospital Portal work) does NOT regenerate any of these — it only
//     repairs the 4 required demo User rows + Central City Clinic's
//     Organization row. Since Admin and Hospital share that one function,
//     this protection already covers Admin; no further architecture change
//     is needed here (Phase 18 confirmed, not duplicated).
//
// What this script does NOT touch, deliberately: the 7 EXTRA_FACILITIES
// demo organizations. Unlike everything above, removing those means
// deleting real Organization rows and their owner User accounts outright —
// a materially bigger, more destructive decision than a detach-style
// cleanup. This script only reports their IDs (dry run and --confirm alike)
// so a human can decide separately; it never deletes them.
//
// Usage:
//   node backend/scripts/cleanupAdminSeedData.js            # dry run — prints counts/IDs only
//   node backend/scripts/cleanupAdminSeedData.js --confirm  # actually deletes the 3 scoped categories
//
// Run against the target database the same way as the Hospital cleanup —
// e.g. `railway ssh -- node scripts/cleanupAdminSeedData.js [--confirm]`
// against the deployed backend service, so it uses Railway's real internal
// DATABASE_URL. This script has NOT been run against production this pass.

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const CONFIRM = process.argv.includes('--confirm');

async function main() {
  const adminUser = await prisma.user.findUnique({ where: { email: 'admin@zoheaca.com' } });
  if (!adminUser) {
    console.log('No admin@zoheaca.com user found — nothing to clean up.');
    return;
  }
  console.log(`Admin user: ${adminUser.id}\n`);

  // The seed's specific security-event subjects (securitySubjects array in
  // seed.js: [patientUsers[11], patientUsers[10], patientUsers[9],
  // doctorUsers[2], staffUsers[3].user, extraFacilityUsers[5],
  // extraFacilityUsers[6], patientUsers[8]]) — reported/scoped by these
  // exact accounts, never a blanket "all SecurityEvent rows" delete, since
  // a real SecurityEvent could exist for the same user for a real reason.
  // orchard@demo.zoheaca.com / mediterraneo@demo.zoheaca.com are
  // extraFacilityUsers[5]/[6] (EXTRA_FACILITIES indices 5/6, Orchard Health
  // Centre and Mediterraneo Hospital). staffUsers[3].user is STAFF[3] —
  // nina.brooks@zoheaca.com — NOT staff@zoheaca.com (that's STAFF[0],
  // Reception Rita, never a security-event subject). Both gaps (the two
  // facility owners and the wrong staff email) were found after the
  // completeness audit showed the original list covered only 9 of the 12
  // seeded rows.
  const demoSubjectEmails = [
    'patient@zoheaca.com', 'priya.sharma@demo.zoheaca.com', 'marcus.holloway@demo.zoheaca.com',
    'emily.carter@demo.zoheaca.com', 'rahul.verma@demo.zoheaca.com', 'sofia.martinez@demo.zoheaca.com',
    'david.kim@demo.zoheaca.com', 'ananya.iyer@demo.zoheaca.com', 'james.oneill@demo.zoheaca.com',
    'grace.thompson@demo.zoheaca.com', 'vikram.nair@demo.zoheaca.com', 'isabella.rossi@demo.zoheaca.com',
    'michael.chen@zoheaca.com', 'nina.brooks@zoheaca.com',
    'orchard@demo.zoheaca.com', 'mediterraneo@demo.zoheaca.com',
  ];
  const demoUsers = await prisma.user.findMany({
    where: { email: { in: demoSubjectEmails } },
    select: { id: true, email: true },
  });
  const demoUserIds = demoUsers.map((u) => u.id);

  const securityEvents = await prisma.securityEvent.findMany({
    where: { userId: { in: demoUserIds } },
    select: { id: true, userId: true, type: true, severity: true, title: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  });

  const auditLogs = await prisma.adminAuditLog.findMany({
    where: { adminId: adminUser.id, metadata: { path: ['source'], equals: 'demo_seed' } },
    select: { id: true, action: true, description: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  });

  const hospitalOwner = await prisma.user.findUnique({ where: { email: 'hospital@zoheaca.com' } });

  // The Notification model has no seed marker field (unlike AdminAuditLog's
  // metadata.source), so recipientId alone is too broad for a reusable
  // production script — a real future admin notification would also have
  // recipientId = admin@zoheaca.com. Instead, use the full compound
  // signature seed.js's adminEvents loop stamps on every one of these 14
  // rows (backend/prisma/seed.js ~line 687-691): actor is the demo
  // hospital account, entityType/entityId both point back at that same
  // demo hospital account (not whatever the notification is actually
  // about — a demo-seed quirk, not how a real notification would be
  // shaped), actionUrl is the literal string '/admin', and type is one of
  // the 14 exact enum-like strings the seed uses. All five conditions
  // must match simultaneously, which a real future notification is very
  // unlikely to reproduce by coincidence.
  const ADMIN_SEED_NOTIFICATION_TYPES = [
    'hospital_registered', 'doctor_verification_due', 'doctor_verified', 'user_growth',
    'appointment_volume', 'blocked_request', 'facility_verified', 'system_health',
    'security_review', 'invoice_summary', 'role_summary', 'data_seeded',
    'weekly_summary', 'admin_reminder',
  ];
  const notifications = hospitalOwner
    ? await prisma.notification.findMany({
      where: {
        recipientId: adminUser.id,
        actorId: hospitalOwner.id,
        entityType: 'user',
        entityId: hospitalOwner.id,
        actionUrl: '/admin',
        type: { in: ADMIN_SEED_NOTIFICATION_TYPES },
      },
      select: { id: true, type: true, title: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    })
    : [];

  const centralCityClinicId = hospitalOwner
    ? (await prisma.organization.findFirst({ where: { ownerId: hospitalOwner.id }, select: { id: true } }))?.id
    : null;
  const extraFacilities = await prisma.organization.findMany({
    where: { id: { not: centralCityClinicId ?? '' } },
    select: { id: true, name: true, ownerId: true, verified: true, owner: { select: { email: true } } },
    orderBy: { createdAt: 'asc' },
  });

  console.log(`Would remove (scoped to seed.js's named demo subjects only):`);
  console.log(`  SecurityEvent rows:   ${securityEvents.length}`);
  for (const e of securityEvents) console.log(`    ${e.id}  ${e.type}/${e.severity}  "${e.title}"  user=${e.userId}`);
  console.log(`  AdminAuditLog rows:   ${auditLogs.length}  (metadata.source = "demo_seed")`);
  for (const a of auditLogs) console.log(`    ${a.id}  ${a.action}  "${a.description}"`);
  console.log(`  Notification rows:    ${notifications.length}  (recipient=admin, actor=entity=hospital demo account, actionUrl=/admin, type in known seed set)`);
  for (const n of notifications) console.log(`    ${n.id}  ${n.type}  "${n.title}"`);

  console.log(`\nNOT touched (reported only — a separate, human decision, never auto-deleted by this script):`);
  console.log(`  Organizations other than Central City Clinic: ${extraFacilities.length}`);
  for (const o of extraFacilities) console.log(`    ${o.id}  "${o.name}"  owner=${o.owner?.email}  verified=${o.verified}`);

  console.log('\nNOT touched: admin@zoheaca.com user, hospital@zoheaca.com, Central City Clinic, every other User account, lab catalog, WhatsApp templates.');

  if (!CONFIRM) {
    console.log('\nDry run only — nothing was deleted. Re-run with --confirm to apply.');
    return;
  }

  console.log('\n--confirm passed. Deleting SecurityEvent / AdminAuditLog / Notification rows only (organizations above are never touched by this script)...');
  await prisma.$transaction([
    prisma.securityEvent.deleteMany({ where: { id: { in: securityEvents.map((e) => e.id) } } }),
    prisma.adminAuditLog.deleteMany({ where: { id: { in: auditLogs.map((a) => a.id) } } }),
    prisma.notification.deleteMany({ where: { id: { in: notifications.map((n) => n.id) } } }),
  ]);
  console.log('Done.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
