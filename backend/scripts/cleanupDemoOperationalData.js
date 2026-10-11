// One-time, opt-in cleanup for the synthetic operational data that
// backend/prisma/seed.js's main() historically attached to the required
// hospital@zoheaca.com ("Central City Clinic") demo account — 2 extra
// doctors, 4 staff, dozens of randomized appointments/invoices/
// consultations/notifications/activity logs. That content was legitimate
// for local/staging demos but should not be what a real Hospital Portal
// login shows.
//
// This script is READ-ONLY (dry run) by default. It only ever touches rows
// scoped to Central City Clinic's own organization id (hospital@zoheaca.com's
// Organization) or to hospital@zoheaca.com's own recipient-scoped rows
// (notifications, security events). It never touches: the hospital user or
// its Organization row (required for login), any Patient/Doctor/Staff User
// account itself (only their relationship rows with this org, where such a
// relationship table exists), the 7 EXTRA_FACILITIES demo hospitals
// (unrelated to Central City Clinic), WhatsApp templates, or the lab test
// catalog (a price list, not operational activity data).
//
// Patients specifically: there is no PatientOrganization/affiliation table
// in the schema — /hospital/patients is a pure computed view over
// Appointment rows (see listHospitalPatients in hospitalController.js). So
// once this script's Appointment deletion runs, patients stop appearing on
// that page automatically; no separate patient cleanup step exists or is
// needed, and no Patient User account or PatientProfile is ever touched.
//
// Usage:
//   node backend/scripts/cleanupDemoOperationalData.js            # dry run — prints counts only
//   node backend/scripts/cleanupDemoOperationalData.js --confirm  # actually deletes
//
// Run this against the target database by pointing DATABASE_URL at it, or
// via `railway ssh -- node scripts/cleanupDemoOperationalData.js [--confirm]`
// against the deployed backend service so it uses Railway's real internal
// DATABASE_URL — this sandbox only has access to a local dev database, so
// it cannot run this against production directly.

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const CONFIRM = process.argv.includes('--confirm');

async function main() {
  const hospitalUser = await prisma.user.findUnique({ where: { email: 'hospital@zoheaca.com' } });
  if (!hospitalUser) {
    console.log('No hospital@zoheaca.com user found — nothing to clean up.');
    return;
  }
  const organization = await prisma.organization.findFirst({ where: { ownerId: hospitalUser.id } });
  if (!organization) {
    console.log('hospital@zoheaca.com has no Organization row — nothing to clean up.');
    return;
  }
  const orgId = organization.id;

  console.log(`Target organization: "${organization.name}" (${orgId})\n`);

  const appointments = await prisma.appointment.findMany({ where: { organizationId: orgId }, select: { id: true, patientId: true } });
  const appointmentIds = appointments.map((a) => a.id);
  const distinctPatientCount = new Set(appointments.map((a) => a.patientId)).size;

  const invoices = await prisma.invoice.findMany({ where: { organizationId: orgId }, select: { id: true } });
  const invoiceIds = invoices.map((i) => i.id);

  const wards = await prisma.ward.findMany({ where: { organizationId: orgId }, select: { id: true } });
  const wardIds = wards.map((w) => w.id);

  const [
    consultationCount, prescriptionCount, invoiceItemCount, paymentCount,
    medicalDocCount, activityLogCount, securityEventCount,
    doctorOrgCount, doctorAvailCount, staffCount, notificationCount,
    labBookingCount, departmentCount, bedCount, admissionCount, receptionCount,
  ] = await Promise.all([
    prisma.consultation.count({ where: { appointmentId: { in: appointmentIds } } }),
    prisma.prescription.count({ where: { consultationId: { in: appointmentIds } } }),
    prisma.invoiceItem.count({ where: { invoiceId: { in: invoiceIds } } }),
    prisma.payment.count({ where: { organizationId: orgId } }),
    prisma.medicalDocument.count({ where: { organizationId: orgId } }),
    prisma.activityLog.count({ where: { organizationId: orgId } }),
    prisma.securityEvent.count({ where: { userId: hospitalUser.id } }),
    prisma.doctorOrganization.count({ where: { organizationId: orgId } }),
    prisma.doctorAvailability.count({ where: { organizationId: orgId } }),
    prisma.organizationMember.count({ where: { organizationId: orgId } }),
    prisma.notification.count({ where: { recipientId: hospitalUser.id } }),
    prisma.labBooking.count({ where: { organizationId: orgId } }),
    prisma.department.count({ where: { organizationId: orgId } }),
    prisma.bed.count({ where: { wardId: { in: wardIds } } }),
    prisma.admission.count({ where: { organizationId: orgId } }),
    prisma.receptionQueueEntry.count({ where: { organizationId: orgId } }),
  ]);

  console.log('Would remove (scoped to this organization only):');
  console.log(`  Appointments:            ${appointmentIds.length}  (patients page will empty automatically — it has no separate affiliation table; ${distinctPatientCount} distinct patient users currently derive from these)`);
  console.log(`  Consultations:           ${consultationCount}`);
  console.log(`  Prescriptions:           ${prescriptionCount}`);
  console.log(`  Invoices:                ${invoiceIds.length}`);
  console.log(`  Invoice line items:      ${invoiceItemCount}`);
  console.log(`  Payments:                ${paymentCount}`);
  console.log(`  Medical documents:       ${medicalDocCount}`);
  console.log(`  Lab bookings:            ${labBookingCount}`);
  console.log(`  Admissions:              ${admissionCount}`);
  console.log(`  Beds (via wards):        ${bedCount}`);
  console.log(`  Wards:                   ${wardIds.length}`);
  console.log(`  Departments:             ${departmentCount}`);
  console.log(`  Reception queue entries: ${receptionCount}`);
  console.log(`  Activity log entries:    ${activityLogCount}`);
  console.log(`  Security events:         ${securityEventCount}`);
  console.log(`  Doctor affiliations:     ${doctorOrgCount}  (detaches doctors from this org — the doctor User accounts themselves are NOT deleted)`);
  console.log(`  Doctor availability:     ${doctorAvailCount}`);
  console.log(`  Staff memberships:       ${staffCount}  (detaches staff from this org — the staff User accounts themselves are NOT deleted)`);
  console.log(`  Hospital-side notifications for hospital@zoheaca.com: ${notificationCount}`);
  console.log('\nNOT touched: hospital@zoheaca.com user, its Organization ("Central City Clinic"), every Patient/Doctor/Staff/Admin User account itself, other demo facilities, lab catalog, WhatsApp templates.');

  if (!CONFIRM) {
    console.log('\nDry run only — nothing was deleted. Re-run with --confirm to apply.');
    return;
  }

  console.log('\n--confirm passed. Deleting...');
  await prisma.$transaction([
    // Independent, no dependents pointing at these — safe first.
    prisma.notification.deleteMany({ where: { recipientId: hospitalUser.id } }),
    prisma.securityEvent.deleteMany({ where: { userId: hospitalUser.id } }),
    prisma.activityLog.deleteMany({ where: { organizationId: orgId } }),
    prisma.receptionQueueEntry.deleteMany({ where: { organizationId: orgId } }),
    prisma.labBooking.deleteMany({ where: { organizationId: orgId } }),  // LabResultItem cascades
    prisma.medicalDocument.deleteMany({ where: { organizationId: orgId } }),  // DocumentAccessLog/Grant cascade
    prisma.payment.deleteMany({ where: { organizationId: orgId } }),  // PaymentEvent cascades
    prisma.invoice.deleteMany({ where: { organizationId: orgId } }),  // InvoiceItem cascades
    prisma.consultation.deleteMany({ where: { appointmentId: { in: appointmentIds } } }),  // Prescription cascades
    prisma.admission.deleteMany({ where: { organizationId: orgId } }),  // AdmissionStatusHistory cascades
    // Appointment cascades: Consultation/Invoice/Review/AppointmentStatusHistory
    // (already explicitly deleted above where a table needed org-level
    // scoping rather than relying purely on cascade).
    prisma.appointment.deleteMany({ where: { organizationId: orgId } }),
    prisma.ward.deleteMany({ where: { organizationId: orgId } }),  // Bed cascades
    prisma.department.deleteMany({ where: { organizationId: orgId } }),
    prisma.doctorAvailability.deleteMany({ where: { organizationId: orgId } }),
    prisma.doctorOrganization.deleteMany({ where: { organizationId: orgId } }),
    prisma.organizationMember.deleteMany({ where: { organizationId: orgId } }),
  ]);
  console.log('Done. Central City Clinic now has no operational demo data — the Hospital Portal will show real empty states until genuine data is created.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
