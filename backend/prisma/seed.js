// Ports backend/src/seed.js + backend/src/seedDemo.js (MongoDB/Mongoose)
// onto the new PostgreSQL/Prisma schema. Same demo accounts, same
// credentials, same variety of appointment/notification/security/audit
// data — so anyone testing against either database sees an equivalent
// demo environment. Re-runnable: re-derived data (appointments, activity
// logs, notifications, security events, audit logs) is cleared and
// rebuilt each run; accounts/profiles are upserted.
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const PERMISSION_KEYS = [
  'assign_doctor',
  'accept_appointment',
  'reject_appointment',
  'block_appointment',
  'manage_staff',
  'manage_doctors',
];

const LOCATIONS = [
  { city: 'Delhi', state: 'Delhi', country: 'India', region: 'South Asia' },
  { city: 'Mumbai', state: 'Maharashtra', country: 'India', region: 'South Asia' },
  { city: 'Bengaluru', state: 'Karnataka', country: 'India', region: 'South Asia' },
  { city: 'Chennai', state: 'Tamil Nadu', country: 'India', region: 'South Asia' },
  { city: 'London', state: 'England', country: 'United Kingdom', region: 'Europe' },
  { city: 'New York', state: 'New York', country: 'United States', region: 'North America' },
  { city: 'Madrid', state: 'Community of Madrid', country: 'Spain', region: 'Europe' },
  { city: 'Seoul', state: 'Seoul', country: 'South Korea', region: 'East Asia' },
  { city: 'Rome', state: 'Lazio', country: 'Italy', region: 'Europe' },
  { city: 'Dubai', state: 'Dubai', country: 'United Arab Emirates', region: 'Middle East' },
  { city: 'Singapore', state: 'Singapore', country: 'Singapore', region: 'Southeast Asia' },
  { city: 'Kolkata', state: 'West Bengal', country: 'India', region: 'South Asia' },
];

const EXTRA_FACILITIES = [
  ['Northstar Medical Center', 'northstar@demo.zoheaca.com', 'hospital', 'Mumbai', 'Maharashtra', 'India', 'South Asia', 240],
  ['Greenview Family Clinic', 'greenview@demo.zoheaca.com', 'clinic', 'Bengaluru', 'Karnataka', 'India', 'South Asia', 0],
  ['Thames Health Hospital', 'thames@demo.zoheaca.com', 'hospital', 'London', 'England', 'United Kingdom', 'Europe', 180],
  ['Hudson Care Network', 'hudson@demo.zoheaca.com', 'hospital', 'New York', 'New York', 'United States', 'North America', 310],
  ['Marina Specialist Clinic', 'marina@demo.zoheaca.com', 'clinic', 'Dubai', 'Dubai', 'United Arab Emirates', 'Middle East', 0],
  ['Orchard Health Centre', 'orchard@demo.zoheaca.com', 'clinic', 'Singapore', 'Singapore', 'Singapore', 'Southeast Asia', 20],
  ['Mediterraneo Hospital', 'mediterraneo@demo.zoheaca.com', 'hospital', 'Madrid', 'Community of Madrid', 'Spain', 'Europe', 155],
];

const PATIENTS = [
  { name: 'Alex Johnson', email: 'patient@zoheaca.com', gender: 'male', dob: '1990-04-12', address: '12 Maple Street, Central City', phone: '9820011122' },
  { name: 'Priya Sharma', email: 'priya.sharma@demo.zoheaca.com', gender: 'female', dob: '1988-09-23', address: '45 Lotus Lane, Central City', phone: '9820011123' },
  { name: 'Marcus Holloway', email: 'marcus.holloway@demo.zoheaca.com', gender: 'male', dob: '1975-01-05', address: '221B Baker Street, Central City', phone: '9820011124' },
  { name: 'Emily Carter', email: 'emily.carter@demo.zoheaca.com', gender: 'female', dob: '1995-11-30', address: '9 Willow Court, Central City', phone: '9820011125' },
  { name: 'Rahul Verma', email: 'rahul.verma@demo.zoheaca.com', gender: 'male', dob: '1982-06-17', address: '78 Riverside Ave, Central City', phone: '9820011126' },
  { name: 'Sofia Martinez', email: 'sofia.martinez@demo.zoheaca.com', gender: 'female', dob: '2000-02-14', address: '3 Palm Grove, Central City', phone: '9820011127' },
  { name: 'David Kim', email: 'david.kim@demo.zoheaca.com', gender: 'male', dob: '1969-08-08', address: '56 Oak Ridge, Central City', phone: '9820011128' },
  { name: 'Ananya Iyer', email: 'ananya.iyer@demo.zoheaca.com', gender: 'female', dob: '1993-03-27', address: '19 Sunset Blvd, Central City', phone: '9820011129' },
  { name: 'James O’Neill', email: 'james.oneill@demo.zoheaca.com', gender: 'male', dob: '1978-12-02', address: '101 Cedar Street, Central City', phone: '9820011130' },
  { name: 'Grace Thompson', email: 'grace.thompson@demo.zoheaca.com', gender: 'other', dob: '1998-07-19', address: '27 Birch Way, Central City', phone: '9820011131' },
  { name: 'Vikram Nair', email: 'vikram.nair@demo.zoheaca.com', gender: 'male', dob: '1985-10-11', address: '64 Harbor View, Central City', phone: '9820011132' },
  { name: 'Isabella Rossi', email: 'isabella.rossi@demo.zoheaca.com', gender: 'female', dob: '1991-05-06', address: '8 Vineyard Lane, Central City', phone: '9820011133' },
];

const DOCTORS = [
  {
    email: 'doctor@zoheaca.com', name: 'Dr. Sarah Johnson', password: 'Doctor@123', phone: '9876543210',
    specialty: 'General Surgery', experienceYears: 8, consultationFee: 500,
    clinicName: 'Central City Clinic', clinicAddress: '221B Baker Street, Central City',
    workingHours: [
      { day: 'mon', start: '09:00', end: '17:00' }, { day: 'tue', start: '09:00', end: '17:00' },
      { day: 'wed', start: '09:00', end: '13:00' }, { day: 'thu', start: '09:00', end: '17:00' },
      { day: 'fri', start: '09:00', end: '16:00' },
    ],
    bio: 'Board-certified general surgeon with 8+ years of experience in laparoscopic and post-operative care. Focused on patient-centered treatment plans and preventive health.',
  },
  {
    email: 'emily.watson@zoheaca.com', name: 'Dr. Emily Watson', password: 'Doctor@123', phone: '9876500011',
    specialty: 'Cardiology', experienceYears: 12, consultationFee: 650,
    clinicName: 'Central City Clinic - Cardiology Wing', clinicAddress: '221B Baker Street, Central City',
    workingHours: [
      { day: 'mon', start: '10:00', end: '18:00' }, { day: 'tue', start: '10:00', end: '18:00' },
      { day: 'thu', start: '10:00', end: '18:00' }, { day: 'fri', start: '10:00', end: '15:00' },
    ],
    bio: 'Interventional cardiologist specializing in preventive cardiac care, echocardiography, and post-cardiac-event rehabilitation. Twelve years treating patients across all age groups.',
  },
  {
    email: 'michael.chen@zoheaca.com', name: 'Dr. Michael Chen', password: 'Doctor@123', phone: '9876500022',
    specialty: 'Pediatrics', experienceYears: 6, consultationFee: 350,
    clinicName: 'Central City Clinic - Pediatrics', clinicAddress: '221B Baker Street, Central City',
    workingHours: [
      { day: 'mon', start: '09:00', end: '14:00' }, { day: 'wed', start: '09:00', end: '14:00' },
      { day: 'fri', start: '09:00', end: '14:00' }, { day: 'sat', start: '09:00', end: '12:00' },
    ],
    bio: 'Pediatrician focused on early childhood development, vaccination schedules, and family-centered care. Known for a calm bedside manner with anxious young patients.',
  },
];

const STAFF = [
  { email: 'staff@zoheaca.com', name: 'Reception Rita', password: 'Staff@123', phone: '9876511111', staffRole: 'receptionist', permissions: ['assign_doctor', 'accept_appointment', 'reject_appointment', 'block_appointment'] },
  { email: 'carlos.rivera@zoheaca.com', name: 'Carlos Rivera', password: 'Staff@123', phone: '9876522222', staffRole: 'coordinator', permissions: ['assign_doctor', 'accept_appointment'] },
  { email: 'priya.malhotra@zoheaca.com', name: 'Priya Malhotra', password: 'Staff@123', phone: '9876533333', staffRole: 'manager', permissions: ['assign_doctor', 'accept_appointment', 'reject_appointment', 'block_appointment', 'manage_doctors', 'manage_staff'] },
  { email: 'nina.brooks@zoheaca.com', name: 'Nina Brooks', password: 'Staff@123', phone: '9876544444', staffRole: 'nurse', permissions: ['accept_appointment'] },
];

const NOTES_POOL = [
  'Follow-up checkup after last visit.', 'Post-operative review, checking incision healing.',
  'Consultation for recurring abdominal pain.', 'Pre-surgery evaluation and bloodwork discussion.',
  'Wound dressing change and infection check.', 'Hernia consultation, discussing treatment options.',
  'Annual physical and general health review.', 'Reviewing recent lab results.',
  'Gallbladder related symptoms, requested evaluation.', 'Appendicitis follow-up, recovery looks good.',
  'Discussing surgical options for chronic condition.', 'Routine check-in, no acute complaints.',
  'Second opinion requested on prior diagnosis.', 'Pain management follow-up after minor procedure.',
  'Pre-anesthesia clearance appointment.', '', '',
];

const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30'];

function pad(n) { return String(n).padStart(2, '0'); }
function toDateKey(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function randomFrom(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function randomInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
async function hash(pw) { return bcrypt.hash(pw, 10); }

async function main() {
  // --- Permission catalog -----------------------------------------------
  const permissionByKey = new Map();
  for (const key of PERMISSION_KEYS) {
    const permission = await prisma.permission.upsert({
      where: { key }, update: {}, create: { key },
    });
    permissionByKey.set(key, permission);
  }

  // --- Base accounts (mirrors seed.js) -----------------------------------
  const patientOwner = await prisma.user.upsert({
    where: { email: 'patient@zoheaca.com' },
    update: {
      name: 'Alex Johnson',
      passwordHash: await hash('Patient@123'),
      role: 'patient',
      accountStatus: 'active',
    },
    create: { name: 'Alex Johnson', email: 'patient@zoheaca.com', passwordHash: await hash('Patient@123'), role: 'patient' },
  });
  await prisma.patientProfile.upsert({
    where: { userId: patientOwner.id }, update: {}, create: { userId: patientOwner.id },
  });

  const hospitalUser = await prisma.user.upsert({
    where: { email: 'hospital@zoheaca.com' },
    update: {
      name: 'Central City Clinic',
      passwordHash: await hash('Hospital@123'),
      role: 'hospital',
      accountStatus: 'active',
    },
    create: { name: 'Central City Clinic', email: 'hospital@zoheaca.com', passwordHash: await hash('Hospital@123'), role: 'hospital' },
  });
  const organization = await prisma.organization.upsert({
    where: { ownerId: hospitalUser.id },
    update: {
      type: 'clinic',
      name: 'Central City Clinic',
      address: '221B Baker Street, Central City',
      verified: true,
    },
    create: {
      ownerId: hospitalUser.id, type: 'clinic', name: 'Central City Clinic',
      address: '221B Baker Street, Central City', verified: true,
    },
  });

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@zoheaca.com' },
    update: {
      name: 'Zoheaca Admin',
      passwordHash: await hash('Admin@123'),
      role: 'admin',
      accountStatus: 'active',
    },
    create: { name: 'Zoheaca Admin', email: 'admin@zoheaca.com', passwordHash: await hash('Admin@123'), role: 'admin' },
  });

  console.log('Base accounts ready: patient, hospital, admin.');

  // --- Location/status/risk on hospital + admin ---------------------------
  await prisma.user.update({
    where: { id: hospitalUser.id },
    data: { ...locationFields(LOCATIONS[0]), accountStatus: 'active', accessRestrictions: [], riskScore: 8, riskLevel: 'low' },
  });
  await prisma.user.update({
    where: { id: adminUser.id },
    data: { ...locationFields(LOCATIONS[0]), accountStatus: 'active', accessRestrictions: [], riskScore: 0, riskLevel: 'low' },
  });

  // --- Patients ------------------------------------------------------------
  const patientUsers = [];
  for (let i = 0; i < PATIENTS.length; i += 1) {
    const p = PATIENTS[i];
    const email = p.email.toLowerCase();
    const user = await prisma.user.upsert({
      where: { email },
      update: {
        name: p.name,
        passwordHash: await hash('Patient@123'),
        phone: p.phone,
        role: 'patient',
      },
      create: { name: p.name, email, passwordHash: await hash('Patient@123'), phone: p.phone, role: 'patient' },
    });
    await prisma.user.update({
      where: { id: user.id },
      data: {
        phone: user.phone || p.phone,
        ...locationFields(LOCATIONS[i % LOCATIONS.length]),
        accountStatus: i === 10 ? 'restricted' : i === 11 ? 'blocked' : 'active',
        accessRestrictions: i === 10 ? ['appointment_booking'] : [],
        moderationReason: i === 10 ? 'Temporary booking limit after unusually frequent requests.' : i === 11 ? 'Blocked demo account for trust and safety workflow testing.' : '',
        riskScore: i === 11 ? 88 : i === 10 ? 64 : i > 7 ? 38 : 8 + i * 2,
        riskLevel: i === 11 ? 'critical' : i === 10 ? 'high' : i > 7 ? 'medium' : 'low',
      },
    });
    await prisma.patientProfile.upsert({
      where: { userId: user.id },
      update: { dob: new Date(p.dob), gender: p.gender, address: p.address },
      create: { userId: user.id, dob: new Date(p.dob), gender: p.gender, address: p.address },
    });
    patientUsers.push(user);
  }
  console.log(`${patientUsers.length} patient profiles ready.`);

  // --- Doctors --------------------------------------------------------------
  const doctorUsers = [];
  for (let i = 0; i < DOCTORS.length; i += 1) {
    const d = DOCTORS[i];
    const email = d.email.toLowerCase();
    const user = await prisma.user.upsert({
      where: { email },
      update: {
        name: d.name,
        passwordHash: await hash(d.password),
        phone: d.phone,
        role: 'doctor',
        accountStatus: 'active',
      },
      create: { name: d.name, email, passwordHash: await hash(d.password), phone: d.phone, role: 'doctor' },
    });
    await prisma.user.update({
      where: { id: user.id },
      data: {
        phone: user.phone || d.phone, ...locationFields(LOCATIONS[i]), accountStatus: 'active',
        riskScore: i === 2 ? 32 : 5 + i * 4, riskLevel: i === 2 ? 'medium' : 'low',
      },
    });
    await prisma.doctorProfile.upsert({
      where: { userId: user.id },
      update: { specialty: d.specialty, experienceYears: d.experienceYears, bio: d.bio, verified: true },
      create: { userId: user.id, specialty: d.specialty, experienceYears: d.experienceYears, bio: d.bio, verified: true },
    });
    await prisma.doctorOrganization.upsert({
      where: { doctorId_organizationId: { doctorId: user.id, organizationId: organization.id } },
      update: { clinicName: d.clinicName, clinicAddress: d.clinicAddress, consultationFee: d.consultationFee, status: 'active' },
      create: { doctorId: user.id, organizationId: organization.id, clinicName: d.clinicName, clinicAddress: d.clinicAddress, consultationFee: d.consultationFee, status: 'active' },
    });
    await prisma.doctorAvailability.deleteMany({ where: { doctorId: user.id, organizationId: organization.id } });
    if (d.workingHours.length) {
      await prisma.doctorAvailability.createMany({
        data: d.workingHours.map((wh) => ({
          doctorId: user.id, organizationId: organization.id,
          dayOfWeek: wh.day, startTime: wh.start, endTime: wh.end,
        })),
      });
    }
    doctorUsers.push(user);
  }
  console.log(`${doctorUsers.length} doctor profiles filled out.`);

  // --- Staff ------------------------------------------------------------------
  const staffUsers = [];
  for (let i = 0; i < STAFF.length; i += 1) {
    const s = STAFF[i];
    const email = s.email.toLowerCase();
    const user = await prisma.user.upsert({
      where: { email },
      update: {
        name: s.name,
        passwordHash: await hash(s.password),
        phone: s.phone,
        role: 'staff',
        accountStatus: 'active',
      },
      create: { name: s.name, email, passwordHash: await hash(s.password), phone: s.phone, role: 'staff' },
    });
    await prisma.user.update({
      where: { id: user.id },
      data: {
        phone: user.phone || s.phone, ...locationFields(LOCATIONS[i % 4]),
        accountStatus: i === 3 ? 'restricted' : 'active',
        accessRestrictions: i === 3 ? ['user_management', 'billing'] : [],
        moderationReason: i === 3 ? 'Role-limited nurse account for access-control UX testing.' : '',
        riskScore: i === 3 ? 35 : 7 + i, riskLevel: i === 3 ? 'medium' : 'low',
      },
    });
    const member = await prisma.organizationMember.upsert({
      where: { userId: user.id },
      update: { staffRole: s.staffRole, organizationId: organization.id },
      create: { userId: user.id, organizationId: organization.id, staffRole: s.staffRole },
    });
    await prisma.userPermission.deleteMany({ where: { userId: user.id } });
    for (const key of s.permissions) {
      await prisma.userPermission.create({
        data: { userId: user.id, permissionId: permissionByKey.get(key).id, grantedById: hospitalUser.id },
      });
    }
    staffUsers.push({ user, staffRole: s.staffRole, permissions: s.permissions, memberId: member.id });
  }
  console.log(`${staffUsers.length} staff profiles filled out.`);

  // --- Extra facilities ----------------------------------------------------
  const extraFacilityUsers = [];
  const extraFacilityOrgs = [];
  for (let i = 0; i < EXTRA_FACILITIES.length; i += 1) {
    const [name, email, profileType, city, state, country, region, bedCapacity] = EXTRA_FACILITIES[i];
    const user = await prisma.user.upsert({
      where: { email },
      update: {},
      create: { name, email, passwordHash: await hash('Hospital@123'), role: 'hospital' },
    });
    await prisma.user.update({
      where: { id: user.id },
      data: {
        locationCity: city, locationState: state, locationCountry: country, locationRegion: region,
        accountStatus: i === 5 ? 'restricted' : i === 6 ? 'blocked' : 'active',
        accessRestrictions: i === 5 ? ['user_management'] : [],
        moderationReason: i === 5 ? 'Pending operational document review.' : i === 6 ? 'Demo blocked facility for moderation testing.' : '',
        riskScore: i === 6 ? 91 : i === 5 ? 58 : 10 + i * 3,
        riskLevel: i === 6 ? 'critical' : i === 5 ? 'medium' : 'low',
      },
    });
    const org = await prisma.organization.upsert({
      where: { ownerId: user.id },
      update: {},
      create: {
        ownerId: user.id, type: profileType, name, city, state, country,
        address: `${20 + i} Health Avenue, ${city}`,
        departments: profileType === 'hospital' ? ['Emergency', 'Cardiology', 'General Medicine'] : ['General Medicine', 'Diagnostics'],
        bedCapacity, verified: i !== 6,
      },
    });
    extraFacilityUsers.push(user);
    extraFacilityOrgs.push(org);
  }
  console.log(`${extraFacilityUsers.length} additional facility profiles filled out.`);

  // --- Join timeline (createdAt/lastLoginAt/loginCount) ---------------------
  const timelineUsers = [hospitalUser, adminUser, ...extraFacilityUsers, ...patientUsers, ...doctorUsers, ...staffUsers.map((s) => s.user)];
  for (let i = 0; i < timelineUsers.length; i += 1) {
    const createdAt = new Date(Date.now() - (i * 4 + 2) * 86400000);
    const lastLoginAt = new Date(Date.now() - (i % 12) * 9 * 3600000);
    await prisma.user.update({
      where: { id: timelineUsers[i].id },
      data: { createdAt, lastLoginAt, loginCount: 3 + i * 2 },
    });
  }

  // --- Appointments ------------------------------------------------------------
  await prisma.notification.deleteMany({ where: { recipientId: { in: timelineUsers.map((u) => u.id) } } });
  await prisma.securityEvent.deleteMany({ where: { userId: { in: timelineUsers.map((u) => u.id) } } });
  await prisma.adminAuditLog.deleteMany({});
  await prisma.activityLog.deleteMany({ where: { organizationId: organization.id } });
  await prisma.medicalDocument.deleteMany({ where: { organizationId: organization.id } });
  await prisma.invoice.deleteMany({ where: { organizationId: organization.id } });
  await prisma.consultation.deleteMany({ where: { appointment: { organizationId: organization.id } } });
  await prisma.appointment.deleteMany({ where: { organizationId: organization.id } });
  console.log('Cleared existing demo appointments, activity logs, and notifications.');

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const appointmentInputs = [];
  const usedSlots = new Map();
  function claimSlot(doctorId, dateKey) {
    const key = `${doctorId}|${dateKey}`;
    if (!usedSlots.has(key)) usedSlots.set(key, new Set());
    const used = usedSlots.get(key);
    let slot = randomFrom(TIME_SLOTS);
    let attempts = 0;
    while (used.has(slot) && attempts < TIME_SLOTS.length) { slot = randomFrom(TIME_SLOTS); attempts += 1; }
    used.add(slot);
    return slot;
  }

  for (const doctorUser of doctorUsers) {
    const roster = shuffle(patientUsers).slice(0, randomInt(6, patientUsers.length));
    for (const patient of roster) {
      const visitCount = randomInt(1, 4);
      for (let i = 0; i < visitCount; i += 1) {
        const offset = randomInt(-75, 21);
        const date = new Date(today);
        date.setDate(date.getDate() + offset);
        const dateKey = toDateKey(date);
        const timeSlot = claimSlot(doctorUser.id, dateKey);
        let status;
        if (offset < -3) status = randomFrom(['completed', 'completed', 'completed', 'cancelled', 'rejected']);
        else if (offset < 0) status = randomFrom(['completed', 'completed', 'cancelled']);
        else if (offset === 0) status = randomFrom(['confirmed', 'pending']);
        else status = randomFrom(['pending', 'confirmed', 'confirmed']);

        appointmentInputs.push({
          patientId: patient.id, organizationId: organization.id, doctorId: doctorUser.id,
          date: dateKey, timeSlot, type: 'clinic', status, notes: randomFrom(NOTES_POOL),
        });
      }
    }
  }

  const inboxPatients = shuffle(patientUsers);
  let inboxIdx = 0;
  const nextInboxPatient = () => inboxPatients[inboxIdx++ % inboxPatients.length];
  const futureDateKey = (maxDaysOut) => {
    const date = new Date(today);
    date.setDate(date.getDate() + randomInt(0, maxDaysOut));
    return toDateKey(date);
  };

  for (let i = 0; i < 6; i += 1) {
    appointmentInputs.push({ patientId: nextInboxPatient().id, organizationId: organization.id, date: futureDateKey(10), timeSlot: randomFrom(TIME_SLOTS), type: 'clinic', status: 'pending', notes: randomFrom(NOTES_POOL) });
  }
  for (let i = 0; i < 4; i += 1) {
    const doctorUser = randomFrom(doctorUsers);
    appointmentInputs.push({ patientId: nextInboxPatient().id, organizationId: organization.id, doctorId: doctorUser.id, requestedDoctorId: doctorUser.id, date: futureDateKey(10), timeSlot: randomFrom(TIME_SLOTS), type: 'clinic', status: 'pending', notes: randomFrom(NOTES_POOL) });
  }
  for (let i = 0; i < 3; i += 1) {
    const doctorUser = randomFrom(doctorUsers);
    appointmentInputs.push({ patientId: nextInboxPatient().id, organizationId: organization.id, doctorId: doctorUser.id, date: futureDateKey(10), timeSlot: randomFrom(TIME_SLOTS), type: 'clinic', status: 'assigned', notes: randomFrom(NOTES_POOL) });
  }

  const lifecycleStatuses = ['pending', 'assigned', 'confirmed', 'completed', 'cancelled', 'rejected', 'blocked'];
  lifecycleStatuses.forEach((status, index) => {
    const date = new Date(today);
    date.setDate(date.getDate() + index - 4);
    appointmentInputs.push({
      patientId: patientUsers[0].id, organizationId: organization.id,
      doctorId: status === 'pending' ? undefined : doctorUsers[0].id,
      requestedDoctorId: status === 'rejected' || status === 'blocked' ? doctorUsers[0].id : undefined,
      date: toDateKey(date), timeSlot: TIME_SLOTS[index], type: 'clinic', status,
      notes: `Deterministic ${status} appointment for complete UX testing.`,
    });
  });

  const insertedAppointments = [];
  for (const input of appointmentInputs) {
    const appointment = await prisma.appointment.create({ data: input });
    insertedAppointments.push(appointment);
    await prisma.appointmentStatusHistory.create({
      data: { appointmentId: appointment.id, fromStatus: null, toStatus: 'pending', changedById: input.patientId, createdAt: appointment.createdAt },
    });
    if (appointment.status !== 'pending') {
      await prisma.appointmentStatusHistory.create({
        data: { appointmentId: appointment.id, fromStatus: 'pending', toStatus: appointment.status, changedById: hospitalUser.id },
      });
    }
  }
  console.log(`Created ${insertedAppointments.length} appointments across ${doctorUsers.length} doctors and ${patientUsers.length} patients.`);

  // Consultation + prescriptions + invoice + medical document for completed visits.
  let completedIdx = 0;
  for (const appointment of insertedAppointments) {
    if (appointment.status !== 'completed') continue;
    const invoiceStatus = ['pending', 'paid', 'overdue'][completedIdx % 3];
    await prisma.consultation.create({
      data: {
        appointmentId: appointment.id,
        diagnosis: completedIdx % 2 ? 'Post-operative recovery review' : 'Routine follow-up examination',
        precautions: 'Stay hydrated, avoid strenuous activity, and return if symptoms worsen.',
        summary: 'Patient is recovering well. Continue medication and schedule a follow-up if needed.',
        prescriptions: {
          create: [
            { medicineName: 'Paracetamol', dosage: '500 mg', frequency: 'Twice daily', duration: '5 days' },
            { medicineName: 'Vitamin D3', dosage: '1000 IU', frequency: 'Once daily', duration: '30 days' },
          ],
        },
      },
    });
    await prisma.medicalDocument.create({
      data: {
        patientId: appointment.patientId, uploadedById: appointment.doctorId, appointmentId: appointment.id,
        organizationId: organization.id, docType: completedIdx % 2 ? 'prescription' : 'report',
        fileUrl: '/uploads/demo-medical-document.pdf', fileMime: 'application/pdf', fileSize: 184320,
      },
    });
    await prisma.invoice.create({
      data: {
        appointmentId: appointment.id, organizationId: organization.id, status: invoiceStatus,
        totalAmount: 1250, issuedDate: new Date(Date.now() - 3 * 86400000),
        dueDate: new Date(Date.now() + (invoiceStatus === 'overdue' ? -2 : 7) * 86400000),
        paidAt: invoiceStatus === 'paid' ? new Date(Date.now() - 86400000) : null,
        notes: 'Demo invoice seeded to test billing status and detail views.',
        items: { create: [{ description: 'Consultation fee', amount: 900 }, { description: 'Diagnostic review', amount: 350 }] },
      },
    });
    completedIdx += 1;
  }

  // --- Activity logs -----------------------------------------------------------
  const patientById = new Map(patientUsers.map((p) => [p.id, p]));
  const doctorById = new Map(doctorUsers.map((d) => [d.id, d]));
  const managerStaff = staffUsers.find((s) => s.permissions.includes('manage_staff')) || staffUsers[0];
  function pickActorForPermission(permission) {
    const candidates = staffUsers.filter((s) => s.permissions.includes(permission));
    if (candidates.length === 0) return { user: hospitalUser, actorRole: 'hospital' };
    return { user: randomFrom(candidates).user, actorRole: 'staff' };
  }

  const activityLogInputs = [];
  for (const appt of insertedAppointments) {
    const patientName = patientById.get(appt.patientId)?.name || 'a patient';
    const doctorName = appt.doctorId ? doctorById.get(appt.doctorId)?.name || 'a doctor' : null;
    const wasStaffAssigned = Boolean(appt.doctorId) && !appt.requestedDoctorId;
    if (wasStaffAssigned && Math.random() < 0.7) {
      const { user, actorRole } = pickActorForPermission('assign_doctor');
      activityLogInputs.push({ organizationId: organization.id, actorId: user.id, actorName: user.name, actorRole, action: 'assign_doctor', description: `Assigned ${doctorName} to ${patientName}'s appointment request`, targetType: 'appointment', targetId: appt.id });
    }
    if (['confirmed', 'completed'].includes(appt.status)) {
      const { user, actorRole } = pickActorForPermission('accept_appointment');
      activityLogInputs.push({ organizationId: organization.id, actorId: user.id, actorName: user.name, actorRole, action: 'accept_appointment', description: `Accepted ${patientName}'s appointment with ${doctorName}`, targetType: 'appointment', targetId: appt.id });
    } else if (appt.status === 'rejected') {
      const { user, actorRole } = pickActorForPermission('reject_appointment');
      activityLogInputs.push({ organizationId: organization.id, actorId: user.id, actorName: user.name, actorRole, action: 'reject_appointment', description: `Rejected ${patientName}'s appointment request`, targetType: 'appointment', targetId: appt.id });
    }
  }
  for (let i = 0; i < DOCTORS.length; i += 1) {
    const user = doctorUsers[i];
    activityLogInputs.push({ organizationId: organization.id, actorId: managerStaff.user.id, actorName: managerStaff.user.name, actorRole: 'staff', action: 'create_doctor', description: `Added ${user.name} to the roster (${DOCTORS[i].specialty})`, targetType: 'doctor', targetId: user.id });
  }
  for (const staff of staffUsers) {
    if (staff.user.id === managerStaff.user.id) continue;
    activityLogInputs.push({ organizationId: organization.id, actorId: managerStaff.user.id, actorName: managerStaff.user.name, actorRole: 'staff', action: 'create_staff', description: `Added ${staff.user.name} as ${staff.staffRole}`, targetType: 'staff', targetId: staff.memberId });
  }
  const coverageAppt = insertedAppointments[0];
  const coveragePatientName = patientById.get(coverageAppt.patientId)?.name || 'a patient';
  const coverageDoctorUser = doctorUsers[0];
  const coverageStaff = staffUsers[0];
  for (const { user, actorRole } of [{ user: hospitalUser, actorRole: 'hospital' }, { user: coverageStaff.user, actorRole: 'staff' }]) {
    activityLogInputs.push(
      { organizationId: organization.id, actorId: user.id, actorName: user.name, actorRole, action: 'create_doctor', description: `Added ${coverageDoctorUser.name} to the roster (${DOCTORS[0].specialty})`, targetType: 'doctor', targetId: coverageDoctorUser.id },
      { organizationId: organization.id, actorId: user.id, actorName: user.name, actorRole, action: 'create_staff', description: `Added ${coverageStaff.user.name} as ${coverageStaff.staffRole}`, targetType: 'staff', targetId: coverageStaff.memberId },
      { organizationId: organization.id, actorId: user.id, actorName: user.name, actorRole, action: 'assign_doctor', description: `Assigned ${coverageDoctorUser.name} to ${coveragePatientName}'s appointment request`, targetType: 'appointment', targetId: coverageAppt.id },
      { organizationId: organization.id, actorId: user.id, actorName: user.name, actorRole, action: 'accept_appointment', description: `Accepted ${coveragePatientName}'s appointment with ${coverageDoctorUser.name}`, targetType: 'appointment', targetId: coverageAppt.id },
      { organizationId: organization.id, actorId: user.id, actorName: user.name, actorRole, action: 'reject_appointment', description: `Rejected ${coveragePatientName}'s appointment request`, targetType: 'appointment', targetId: coverageAppt.id },
      { organizationId: organization.id, actorId: user.id, actorName: user.name, actorRole, action: 'block_appointment', description: `Blocked ${coveragePatientName}'s appointment request`, targetType: 'appointment', targetId: coverageAppt.id },
    );
  }
  await prisma.activityLog.createMany({ data: activityLogInputs });
  console.log(`Created ${activityLogInputs.length} activity log entries across ${staffUsers.length} staff members.`);

  // --- Notifications -------------------------------------------------------------
  const appointmentFor = (status, patientId = null, doctorId = null) =>
    insertedAppointments.find((a) => a.status === status && (!patientId || a.patientId === patientId) && (!doctorId || a.doctorId === doctorId))
    || insertedAppointments[0];
  const demoPatient = patientUsers[0];
  const sampleConfirmed = appointmentFor('confirmed', demoPatient.id);
  const sampleCompleted = appointmentFor('completed', demoPatient.id);
  const samplePending = appointmentFor('pending');
  const sampleDoctor = doctorById.get(sampleConfirmed.doctorId) || doctorUsers[0];
  const commonDetails = (appointment, extra = {}) => ({
    date: appointment.date, timeSlot: appointment.timeSlot, status: appointment.status,
    patientName: patientById.get(appointment.patientId)?.name,
    doctorName: appointment.doctorId ? doctorById.get(appointment.doctorId)?.name : null,
    hospitalName: hospitalUser.name, ...extra,
  });
  const notificationInputs = [];
  let notifSeq = 0;
  const addNotification = (n) => {
    const createdAt = new Date(Date.now() - notifSeq * 42 * 60000);
    notifSeq += 1;
    notificationInputs.push({ createdAt, ...n });
  };
  const appointmentNotification = (recipientId, actorId, appointment, data) => {
    const { details = {}, ...notification } = data;
    addNotification({ recipientId, actorId, ...notification, details: commonDetails(appointment, details), entityType: 'appointment', entityId: appointment.id });
  };

  const patientEvents = [
    ['appointment_requested', 'Appointment request submitted', 'Your appointment request was sent to the facility.', 'appointment', 'normal', samplePending, '/patient/appointments'],
    ['doctor_assigned', 'Doctor assigned', `${sampleDoctor.name} was assigned to your request.`, 'appointment', 'normal', appointmentFor('assigned', demoPatient.id), '/patient/appointments'],
    ['appointment_confirmed', 'Appointment confirmed', `Your appointment with ${sampleDoctor.name} is confirmed.`, 'appointment', 'high', sampleConfirmed, '/patient/appointments'],
    ['appointment_rejected', 'Appointment request declined', 'The facility could not accept this appointment request.', 'appointment', 'high', appointmentFor('rejected', demoPatient.id), '/patient/appointments'],
    ['appointment_blocked', 'Appointment request blocked', 'This request was blocked. Contact the facility for assistance.', 'appointment', 'urgent', appointmentFor('blocked', demoPatient.id), '/patient/appointments'],
    ['appointment_cancelled', 'Appointment cancelled', 'Your appointment cancellation was recorded.', 'appointment', 'normal', appointmentFor('cancelled', demoPatient.id), '/patient/appointments'],
    ['appointment_completed', 'Consultation completed', 'Your consultation is complete and the record is available.', 'medical', 'normal', sampleCompleted, '/patient/medical-records'],
    ['consultation_updated', 'Consultation notes updated', `${sampleDoctor.name} updated your diagnosis and care instructions.`, 'medical', 'high', sampleCompleted, '/patient/medical-records'],
    ['medical_document_added', 'New lab report available', 'A lab report was added to your medical record.', 'medical', 'high', sampleCompleted, '/patient/medical-records'],
    ['prescription_added', 'Prescription available', 'Your latest prescription is ready to review.', 'medical', 'high', sampleCompleted, '/patient/medical-records'],
    ['invoice_created', 'New invoice available', 'An invoice for ₹1,250 was issued.', 'billing', 'high', sampleCompleted, '/patient/medical-records'],
    ['invoice_updated', 'Invoice updated', 'Your consultation invoice details were updated.', 'billing', 'normal', sampleCompleted, '/patient/medical-records'],
    ['invoice_paid', 'Payment received', 'Payment of ₹1,250 was recorded successfully.', 'billing', 'normal', sampleCompleted, '/patient/medical-records'],
    ['invoice_overdue', 'Invoice payment overdue', 'Your invoice payment is overdue. Please review the due date.', 'billing', 'urgent', sampleCompleted, '/patient/medical-records'],
    ['appointment_reminder', 'Appointment tomorrow', `Remember your appointment with ${sampleDoctor.name} tomorrow.`, 'appointment', 'high', sampleConfirmed, '/patient/appointments'],
    ['welcome', 'Welcome to Zoheaca', 'Your patient profile is ready. Find doctors and manage your care in one place.', 'account', 'normal', sampleConfirmed, '/patient/dashboard'],
    ['profile_reminder', 'Complete your health profile', 'Add your date of birth, gender, and address for better care coordination.', 'account', 'low', sampleConfirmed, '/patient/dashboard'],
  ];
  patientEvents.forEach(([type, title, message, category, priority, appointment, actionUrl], index) => appointmentNotification(
    demoPatient.id, index > 6 && index < 14 ? sampleDoctor.id : hospitalUser.id, appointment,
    { type, title, message, category, priority, actionUrl, readAt: index % 4 === 0 ? new Date() : null,
      details: type.includes('invoice') ? { totalAmount: 1250, invoiceStatus: type.replace('invoice_', ''), dueDate: new Date(Date.now() + 7 * 86400000) } : type === 'consultation_updated' ? { diagnosis: 'Routine follow-up examination', medicinesCount: 2 } : type === 'medical_document_added' ? { fileName: 'Lab-report.pdf', documentType: 'report' } : {} },
  ));

  const hospitalEvents = [
    ['new_appointment_request', 'New appointment request', 'A patient submitted a new unassigned request.', 'appointment', 'high'],
    ['tagged_doctor_request', 'Doctor-specific request', `A patient requested ${sampleDoctor.name}.`, 'appointment', 'high'],
    ['appointment_cancelled', 'Appointment cancelled by patient', 'A confirmed visit was cancelled by the patient.', 'appointment', 'high'],
    ['queue_growing', 'Appointment queue needs attention', 'There are multiple requests waiting for action.', 'system', 'urgent'],
    ['doctor_away', 'Doctor status changed', `${doctorUsers[1].name} is currently away.`, 'account', 'normal'],
    ['doctor_added', 'Doctor added to roster', `${doctorUsers[2].name} joined the facility roster.`, 'account', 'normal'],
    ['staff_added', 'Staff account created', `${staffUsers[0].user.name} was added as receptionist.`, 'account', 'normal'],
    ['permission_changed', 'Staff permissions updated', 'Appointment management permissions were changed.', 'account', 'high'],
    ['daily_summary', 'Daily schedule summary', 'Today has 8 confirmed appointments and 3 pending requests.', 'system', 'normal'],
    ['appointment_confirmed', 'Appointment confirmed', 'The appointment was added to the doctor schedule.', 'appointment', 'normal'],
    ['appointment_rejected', 'Appointment declined', 'A pending request was declined by staff.', 'appointment', 'normal'],
    ['appointment_blocked', 'Appointment blocked', 'A request was blocked and logged for review.', 'appointment', 'high'],
    ['invoice_overdue', 'Outstanding patient invoice', 'An invoice of ₹1,250 is overdue.', 'billing', 'high'],
    ['system_update', 'Zoheaca workspace updated', 'Notification and appointment queue improvements are now active.', 'system', 'low'],
    ['weekly_summary', 'Weekly facility summary', '69 appointments, 12 patients, and 3 doctors were active this week.', 'system', 'normal'],
    ['profile_verified', 'Facility profile verified', 'Your facility profile is verified and visible.', 'account', 'normal'],
  ];
  hospitalEvents.forEach(([type, title, message, category, priority], index) => appointmentNotification(
    hospitalUser.id, index < 3 ? demoPatient.id : managerStaff.user.id, index === 0 ? samplePending : sampleConfirmed,
    { type, title, message, category, priority, actionUrl: category === 'appointment' ? '/hospital/appointments' : category === 'account' ? '/hospital/staff' : '/hospital', readAt: index % 5 === 0 ? new Date() : null },
  ));

  for (const staff of staffUsers) {
    hospitalEvents.slice(0, 14).forEach(([type, title, message, category, priority], index) => appointmentNotification(
      staff.user.id, index < 3 ? demoPatient.id : hospitalUser.id, index === 0 ? samplePending : sampleConfirmed,
      { type, title, message, category, priority, actionUrl: category === 'appointment' ? '/hospital/appointments' : '/hospital', readAt: index % 4 === 0 ? new Date() : null, details: { staffRole: staff.staffRole } },
    ));
  }

  for (const doctor of doctorUsers) {
    const doctorConfirmed = appointmentFor('confirmed', null, doctor.id);
    const doctorCompleted = appointmentFor('completed', null, doctor.id);
    const doctorEvents = [
      ['appointment_confirmed', 'New confirmed appointment', 'A patient was added to your schedule.', 'appointment', 'high', doctorConfirmed],
      ['appointment_cancelled', 'Patient cancelled appointment', 'A scheduled patient cancelled their visit.', 'appointment', 'high', doctorConfirmed],
      ['appointment_reminder', 'Next appointment in one hour', 'Review the patient history before the visit.', 'appointment', 'high', doctorConfirmed],
      ['schedule_summary', 'Today’s schedule', 'You have 5 confirmed consultations today.', 'system', 'normal', doctorConfirmed],
      ['consultation_saved', 'Consultation saved', 'Diagnosis, medicines, and precautions were saved.', 'medical', 'normal', doctorCompleted],
      ['document_uploaded', 'Medical document uploaded', 'Prescription.pdf was added to the patient record.', 'medical', 'normal', doctorCompleted],
      ['invoice_created', 'Invoice created', 'A ₹1,250 invoice was created for the consultation.', 'billing', 'normal', doctorCompleted],
      ['invoice_paid', 'Invoice paid', 'The patient payment of ₹1,250 was recorded.', 'billing', 'normal', doctorCompleted],
      ['doctor_verified', 'Doctor profile verified', 'Your profile is verified and visible to patients.', 'account', 'high', doctorConfirmed],
      ['profile_view', 'Profile activity', 'Patients viewed your profile this week.', 'account', 'low', doctorConfirmed],
      ['new_patient', 'New patient added', 'A confirmed appointment added a patient to your roster.', 'medical', 'normal', doctorConfirmed],
      ['follow_up_due', 'Patient follow-up due', 'A completed patient visit is due for follow-up.', 'medical', 'high', doctorCompleted],
      ['schedule_changed', 'Working hours updated', 'Your facility updated your available hours.', 'account', 'normal', doctorConfirmed],
      ['weekly_summary', 'Weekly practice summary', 'Review your completed visits and upcoming schedule.', 'system', 'low', doctorConfirmed],
    ];
    doctorEvents.forEach(([type, title, message, category, priority, appointment], index) => appointmentNotification(
      doctor.id, hospitalUser.id, appointment,
      { type, title, message, category, priority, actionUrl: category === 'appointment' ? '/doctor/appointments' : category === 'account' ? '/doctor/profile' : '/doctor/patients', readAt: index % 5 === 0 ? new Date() : null,
        details: category === 'billing' ? { totalAmount: 1250, invoiceStatus: type === 'invoice_paid' ? 'paid' : 'pending' } : category === 'medical' ? { diagnosis: 'Routine follow-up examination', medicinesCount: 2, fileName: type === 'document_uploaded' ? 'Prescription.pdf' : undefined } : {} },
    ));
  }

  const adminEvents = [
    ['hospital_registered', 'New facility registered', `${hospitalUser.name} registered on Zoheaca.`, 'account', 'high'],
    ['doctor_verification_due', 'Doctor verification required', 'A doctor profile is waiting for verification.', 'account', 'urgent'],
    ['doctor_verified', 'Doctor verified', `${doctorUsers[0].name} was successfully verified.`, 'account', 'normal'],
    ['user_growth', 'New patient registrations', '12 demo patients are active on the platform.', 'system', 'normal'],
    ['appointment_volume', 'Appointment volume update', `${insertedAppointments.length} appointments are available for oversight.`, 'appointment', 'normal'],
    ['blocked_request', 'Blocked request review', 'A blocked appointment request is available for audit.', 'appointment', 'high'],
    ['facility_verified', 'Facility profile verified', `${hospitalUser.name} passed profile verification.`, 'account', 'normal'],
    ['system_health', 'All systems operational', 'API, database, uploads, and notification delivery are healthy.', 'system', 'low'],
    ['security_review', 'Security review complete', 'No unusual authentication activity was detected.', 'system', 'normal'],
    ['invoice_summary', 'Platform billing summary', 'Demo billing records include pending, paid, and overdue invoices.', 'billing', 'normal'],
    ['role_summary', 'Role coverage ready', 'Patient, doctor, hospital, staff, and admin test accounts are ready.', 'system', 'normal'],
    ['data_seeded', 'Demo data refreshed', 'The full-feature demonstration dataset was seeded successfully.', 'system', 'normal'],
    ['weekly_summary', 'Weekly platform summary', 'Review facilities, users, appointments, and verification activity.', 'system', 'low'],
    ['admin_reminder', 'Oversight review reminder', 'Review unverified profiles and blocked appointments.', 'account', 'high'],
  ];
  adminEvents.forEach(([type, title, message, category, priority], index) => addNotification({
    recipientId: adminUser.id, actorId: hospitalUser.id, type, title, message, category, priority,
    details: { facilityName: hospitalUser.name, email: hospitalUser.email, status: index % 2 ? 'requires review' : 'active' },
    entityType: 'user', entityId: hospitalUser.id, actionUrl: '/admin', readAt: index % 5 === 0 ? new Date() : null,
  }));

  await prisma.notification.createMany({ data: notificationInputs });
  console.log(`Created ${notificationInputs.length} role-specific notifications.`);

  // --- Security events + admin audit log ------------------------------------
  const securitySubjects = [patientUsers[11], patientUsers[10], patientUsers[9], doctorUsers[2], staffUsers[3].user, extraFacilityUsers[5], extraFacilityUsers[6], patientUsers[8]];
  const securityTemplates = [
    ['fake_profile', 'critical', 'open', 92, 'Likely synthetic patient profile', ['Disposable-looking email pattern', 'Incomplete identity metadata', 'Repeated profile edits']],
    ['spam', 'high', 'investigating', 78, 'Possible appointment spam', ['12 requests within seven days', 'Repeated time-slot selection', 'High cancellation ratio']],
    ['misbehavior', 'high', 'open', 74, 'Repeated rejected requests', ['Multiple blocked requests', 'Facility reports received', 'Repeated policy warnings']],
    ['unusual_activity', 'medium', 'resolved', 48, 'Unusual sign-in pattern', ['Rapid location changes', 'New device signature']],
    ['access_violation', 'medium', 'open', 55, 'Restricted action attempted', ['Billing action denied', 'Role permission mismatch']],
    ['fake_profile', 'medium', 'dismissed', 44, 'Facility authenticity review', ['Incomplete registration metadata', 'Document review requested']],
    ['misbehavior', 'critical', 'investigating', 95, 'Facility policy breach', ['Repeated patient complaints', 'Verification mismatch', 'Blocked-request anomaly']],
    ['spam', 'medium', 'resolved', 46, 'High request velocity', ['8 requests in 24 hours', 'No duplicate payment activity']],
    ['unusual_activity', 'high', 'open', 81, 'Account activity anomaly', ['Login frequency spike', 'Multiple failed access attempts']],
    ['fake_profile', 'low', 'dismissed', 28, 'Profile completeness check', ['Missing optional profile photograph']],
    ['access_violation', 'high', 'resolved', 72, 'Unauthorized feature attempt', ['User-management endpoint denied', 'Restriction enforcement confirmed']],
    ['spam', 'critical', 'open', 89, 'Automated booking pattern', ['Machine-like booking intervals', 'Repeated identical notes']],
  ];
  await prisma.securityEvent.createMany({
    data: securityTemplates.map(([type, severity, status, score, title, signals], index) => ({
      userId: securitySubjects[index % securitySubjects.length].id,
      type, severity, status, score, title,
      description: `Automated and behavioral monitoring identified ${signals.length} signals requiring ${status === 'open' ? 'review' : status}.`,
      signals,
      evidence: { appointmentVelocity: 3 + index, rejectedRequests: index % 5, confidence: score },
      reviewedById: ['resolved', 'dismissed', 'investigating'].includes(status) ? adminUser.id : null,
      reviewedAt: ['resolved', 'dismissed', 'investigating'].includes(status) ? new Date(Date.now() - index * 3600000) : null,
      resolutionNote: status === 'resolved' ? 'Reviewed and mitigated; continued monitoring enabled.' : status === 'dismissed' ? 'False positive after manual profile review.' : '',
      createdAt: new Date(Date.now() - index * 6 * 3600000),
    })),
  });

  const auditActions = [
    ['run_risk_detection', 'platform', null, 'Completed automated trust and safety scan'],
    ['update_user_access', 'user', patientUsers[10].id, `Restricted booking access for ${patientUsers[10].email}`],
    ['block_user', 'user', patientUsers[11].id, `Blocked high-risk profile ${patientUsers[11].email}`],
    ['review_security_event', 'security_event', null, 'Resolved unusual sign-in investigation'],
    ['create_hospital', 'hospital', extraFacilityUsers[0].id, `Created facility profile for ${extraFacilityUsers[0].name}`],
    ['verify_facility', 'hospital', extraFacilityUsers[1].id, `Verified ${extraFacilityUsers[1].name}`],
    ['verify_doctor', 'doctor', doctorUsers[0].id, `Verified ${doctorUsers[0].name}`],
    ['update_user_access', 'user', staffUsers[3].user.id, `Limited billing access for ${staffUsers[3].user.name}`],
    ['review_security_event', 'security_event', null, 'Dismissed false-positive profile signal'],
    ['export_analytics', 'platform', null, 'Reviewed 90-day growth and location analytics'],
    ['update_facility', 'hospital', extraFacilityUsers[5].id, `Placed ${extraFacilityUsers[5].name} under document review`],
    ['system_review', 'platform', null, 'Completed weekly administrator oversight review'],
  ];
  await prisma.adminAuditLog.createMany({
    data: auditActions.map(([action, targetType, targetId, description], index) => ({
      adminId: adminUser.id, action, targetType, targetId, description,
      metadata: { source: 'demo_seed', sequence: index + 1 },
      createdAt: new Date(Date.now() - index * 8 * 3600000),
    })),
  });
  console.log('Created 12 security events and 12 admin audit entries.');

  // --- WhatsApp template catalog (Phase 9) -----------------------------------
  const templates = [
    { name: 'appointment_reminder', provider: 'meta', language: 'en_US', bodyPreview: 'Reminder: you have an appointment with {{1}} on {{2}} at {{3}}.' },
    { name: 'appointment_confirmed', provider: 'meta', language: 'en_US', bodyPreview: 'Your appointment with {{1}} on {{2}} at {{3}} is confirmed.' },
    { name: 'welcome_patient', provider: 'twilio', language: 'en', bodyPreview: 'Welcome to {{1}}! Reply STOP to opt out of WhatsApp updates.' },
  ];
  for (const t of templates) {
    await prisma.whatsAppTemplate.upsert({ where: { name: t.name }, update: t, create: t });
  }
  console.log(`${templates.length} WhatsApp templates ready.`);

  // --- Lab test catalog (Phase 1 API build) ----------------------------------
  const labTests = [
    { name: 'Complete Blood Count (CBC)', category: 'Hematology', price: '450.00', homeCollectionAvailable: true, turnaroundHours: 24 },
    { name: 'Lipid Profile', category: 'Biochemistry', price: '650.00', homeCollectionAvailable: true, turnaroundHours: 24 },
    { name: 'Thyroid Panel (T3, T4, TSH)', category: 'Endocrinology', price: '850.00', homeCollectionAvailable: true, turnaroundHours: 48 },
    { name: 'HbA1c (Diabetes Screening)', category: 'Biochemistry', price: '550.00', homeCollectionAvailable: true, turnaroundHours: 24 },
    { name: 'Liver Function Test (LFT)', category: 'Biochemistry', price: '700.00', homeCollectionAvailable: false, turnaroundHours: 24 },
    { name: 'Chest X-Ray', category: 'Radiology', price: '900.00', homeCollectionAvailable: false, turnaroundHours: 4 },
  ];
  for (const t of labTests) {
    const existing = await prisma.labTestCatalog.findFirst({ where: { organizationId: organization.id, name: t.name } });
    if (!existing) await prisma.labTestCatalog.create({ data: { ...t, organizationId: organization.id } });
  }
  console.log(`${labTests.length} lab catalog entries ready for ${organization.name}.`);

  console.log('Demo seed complete.');
}

function locationFields(loc) {
  return { locationCity: loc.city, locationState: loc.state, locationCountry: loc.country, locationRegion: loc.region };
}

export { main as seedPg };

// Server-boot self-healing. This must NEVER trigger the full operational
// demo dataset (main(), below) — that function unconditionally wipes and
// rebuilds every appointment/invoice/notification/activity-log row for
// Central City Clinic with fresh randomized (Math.random()) content on
// every run. Running that automatically on every deploy/restart is exactly
// what caused production's Hospital Portal to keep showing (and silently
// regenerating) synthetic patients/doctors/appointments — see the
// 2026 Hospital Portal cleanup audit. This function only ever repairs the
// four bare login accounts + the hospital's own Organization row (nothing
// operational), so a stale/missing demo login self-heals without ever
// touching operational data a real user may have since created or a prior
// cleanup may have intentionally removed.
export async function ensurePgDemoAccounts() {
  const REQUIRED_DEMO_ACCOUNTS = [
    { email: 'patient@zoheaca.com', pass: 'Patient@123', role: 'patient', name: 'Alex Johnson' },
    { email: 'doctor@zoheaca.com', pass: 'Doctor@123', role: 'doctor', name: 'Dr. Sarah Johnson' },
    { email: 'hospital@zoheaca.com', pass: 'Hospital@123', role: 'hospital', name: 'Central City Clinic' },
    { email: 'admin@zoheaca.com', pass: 'Admin@123', role: 'admin', name: 'Zoheaca Admin' },
  ];

  try {
    const existing = await prisma.user.findMany({
      where: { email: { in: REQUIRED_DEMO_ACCOUNTS.map((a) => a.email) } },
      select: { id: true, email: true, passwordHash: true, role: true, accountStatus: true },
    });
    const userMap = new Map(existing.map((u) => [u.email, u]));

    let needsRepair = false;
    for (const acc of REQUIRED_DEMO_ACCOUNTS) {
      const u = userMap.get(acc.email);
      if (!u || u.role !== acc.role || u.accountStatus !== 'active') {
        needsRepair = true;
        break;
      }
      const match = await bcrypt.compare(acc.pass, u.passwordHash);
      if (!match) {
        needsRepair = true;
        break;
      }
    }

    let hospitalUser = userMap.get('hospital@zoheaca.com');
    if (!needsRepair) {
      const org = await prisma.organization.findFirst({ where: { ownerId: hospitalUser.id } });
      if (!org) needsRepair = true;
    }

    if (!needsRepair) {
      console.log('[PostgreSQL] Seed verification: all 4 demo accounts verified (patient, doctor, hospital, admin).');
      return;
    }

    console.log('[PostgreSQL] Seed verification: missing or stale demo login detected. Repairing required accounts only (no operational data touched)...');
    for (const acc of REQUIRED_DEMO_ACCOUNTS) {
      await prisma.user.upsert({
        where: { email: acc.email },
        update: { name: userMap.get(acc.email)?.role === acc.role ? undefined : acc.name, passwordHash: await hash(acc.pass), role: acc.role, accountStatus: 'active' },
        create: { name: acc.name, email: acc.email, passwordHash: await hash(acc.pass), role: acc.role },
      });
    }
    const patientOwner = await prisma.user.findUnique({ where: { email: 'patient@zoheaca.com' } });
    await prisma.patientProfile.upsert({ where: { userId: patientOwner.id }, update: {}, create: { userId: patientOwner.id } });
    const doctorOwner = await prisma.user.findUnique({ where: { email: 'doctor@zoheaca.com' } });
    await prisma.doctorProfile.upsert({
      where: { userId: doctorOwner.id }, update: { verified: true },
      create: { userId: doctorOwner.id, specialty: 'General Surgery', experienceYears: 8, verified: true },
    });
    hospitalUser = await prisma.user.findUnique({ where: { email: 'hospital@zoheaca.com' } });
    await prisma.organization.upsert({
      where: { ownerId: hospitalUser.id },
      update: {},
      create: { ownerId: hospitalUser.id, type: 'clinic', name: 'Central City Clinic', address: '221B Baker Street, Central City', verified: true },
    });
    console.log('[PostgreSQL] Seed verification: required demo accounts repaired.');
  } catch (err) {
    console.error('[PostgreSQL] Error during demo accounts verification:', err.message);
  }
}

if (process.argv[1] && (process.argv[1].endsWith('seed.js') || process.argv[1].endsWith('seed'))) {
  main()
    .catch((err) => {
      console.error(err);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
