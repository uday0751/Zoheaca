import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { connectDB } from './config/db.js';
import User from './models/User.js';
import PatientProfile from './models/PatientProfile.js';
import DoctorProfile from './models/DoctorProfile.js';
import StaffProfile from './models/StaffProfile.js';
import Appointment from './models/Appointment.js';
import ActivityLog from './models/ActivityLog.js';
import Notification from './models/Notification.js';
import HospitalProfile from './models/HospitalProfile.js';
import SecurityEvent from './models/SecurityEvent.js';
import AdminAuditLog from './models/AdminAuditLog.js';

const HOSPITAL_EMAIL = 'hospital@zoheaca.com';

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
    email: 'doctor@zoheaca.com',
    name: 'Dr. Sarah Johnson',
    password: 'Doctor@123',
    phone: '9876543210',
    specialty: 'General Surgery',
    experienceYears: 8,
    consultationFee: 500,
    clinicName: 'Central City Clinic',
    clinicAddress: '221B Baker Street, Central City',
    workingHours: [
      { day: 'mon', start: '09:00', end: '17:00' },
      { day: 'tue', start: '09:00', end: '17:00' },
      { day: 'wed', start: '09:00', end: '13:00' },
      { day: 'thu', start: '09:00', end: '17:00' },
      { day: 'fri', start: '09:00', end: '16:00' },
    ],
    bio: 'Board-certified general surgeon with 8+ years of experience in laparoscopic and post-operative care. Focused on patient-centered treatment plans and preventive health.',
  },
  {
    email: 'emily.watson@zoheaca.com',
    name: 'Dr. Emily Watson',
    password: 'Doctor@123',
    phone: '9876500011',
    specialty: 'Cardiology',
    experienceYears: 12,
    consultationFee: 650,
    clinicName: 'Central City Clinic - Cardiology Wing',
    clinicAddress: '221B Baker Street, Central City',
    workingHours: [
      { day: 'mon', start: '10:00', end: '18:00' },
      { day: 'tue', start: '10:00', end: '18:00' },
      { day: 'thu', start: '10:00', end: '18:00' },
      { day: 'fri', start: '10:00', end: '15:00' },
    ],
    bio: 'Interventional cardiologist specializing in preventive cardiac care, echocardiography, and post-cardiac-event rehabilitation. Twelve years treating patients across all age groups.',
  },
  {
    email: 'michael.chen@zoheaca.com',
    name: 'Dr. Michael Chen',
    password: 'Doctor@123',
    phone: '9876500022',
    specialty: 'Pediatrics',
    experienceYears: 6,
    consultationFee: 350,
    clinicName: 'Central City Clinic - Pediatrics',
    clinicAddress: '221B Baker Street, Central City',
    workingHours: [
      { day: 'mon', start: '09:00', end: '14:00' },
      { day: 'wed', start: '09:00', end: '14:00' },
      { day: 'fri', start: '09:00', end: '14:00' },
      { day: 'sat', start: '09:00', end: '12:00' },
    ],
    bio: 'Pediatrician focused on early childhood development, vaccination schedules, and family-centered care. Known for a calm bedside manner with anxious young patients.',
  },
];

const STAFF = [
  {
    email: 'staff@zoheaca.com',
    name: 'Reception Rita',
    password: 'Staff@123',
    phone: '9876511111',
    staffRole: 'receptionist',
    permissions: ['assign_doctor', 'accept_appointment', 'reject_appointment', 'block_appointment'],
  },
  {
    email: 'carlos.rivera@zoheaca.com',
    name: 'Carlos Rivera',
    password: 'Staff@123',
    phone: '9876522222',
    staffRole: 'coordinator',
    permissions: ['assign_doctor', 'accept_appointment'],
  },
  {
    email: 'priya.malhotra@zoheaca.com',
    name: 'Priya Malhotra',
    password: 'Staff@123',
    phone: '9876533333',
    staffRole: 'manager',
    permissions: [
      'assign_doctor',
      'accept_appointment',
      'reject_appointment',
      'block_appointment',
      'manage_doctors',
      'manage_staff',
    ],
  },
  {
    email: 'nina.brooks@zoheaca.com',
    name: 'Nina Brooks',
    password: 'Staff@123',
    phone: '9876544444',
    staffRole: 'nurse',
    permissions: ['accept_appointment'],
  },
];

const NOTES_POOL = [
  'Follow-up checkup after last visit.',
  'Post-operative review, checking incision healing.',
  'Consultation for recurring abdominal pain.',
  'Pre-surgery evaluation and bloodwork discussion.',
  'Wound dressing change and infection check.',
  'Hernia consultation, discussing treatment options.',
  'Annual physical and general health review.',
  'Reviewing recent lab results.',
  'Gallbladder related symptoms, requested evaluation.',
  'Appendicitis follow-up, recovery looks good.',
  'Discussing surgical options for chronic condition.',
  'Routine check-in, no acute complaints.',
  'Second opinion requested on prior diagnosis.',
  'Pain management follow-up after minor procedure.',
  'Pre-anesthesia clearance appointment.',
  '',
  '',
];

const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30'];

function pad(n) {
  return String(n).padStart(2, '0');
}
function toDateKey(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function randomFrom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}
function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

async function seedDemo() {
  if (mongoose.connection.readyState === 0) {
    await connectDB();
  }

  const hospitalUser = await User.findOne({ email: HOSPITAL_EMAIL });
  if (!hospitalUser) {
    throw new Error(`Run "npm run seed" first to create ${HOSPITAL_EMAIL}`);
  }
  hospitalUser.location = LOCATIONS[0];
  hospitalUser.accountStatus = 'active';
  hospitalUser.accessRestrictions = [];
  hospitalUser.riskScore = 8;
  hospitalUser.riskLevel = 'low';
  await hospitalUser.save();
  const adminUser = await User.findOne({ role: 'admin' });
  if (adminUser) {
    adminUser.location = LOCATIONS[0];
    adminUser.accountStatus = 'active';
    adminUser.accessRestrictions = [];
    adminUser.riskScore = 0;
    adminUser.riskLevel = 'low';
    await adminUser.save();
  }

  const patientUsers = [];
  for (let patientIndex = 0; patientIndex < PATIENTS.length; patientIndex += 1) {
    const p = PATIENTS[patientIndex];
    const email = p.email.toLowerCase();
    let user = await User.findOne({ email });
    if (!user) {
      const passwordHash = await bcrypt.hash('Patient@123', 10);
      user = await User.create({ name: p.name, email, passwordHash, phone: p.phone, role: 'patient' });
      console.log(`Created patient: ${email}`);
    }
    user.phone = user.phone || p.phone;
    user.location = LOCATIONS[patientIndex % LOCATIONS.length];
    user.accountStatus = patientIndex === 10 ? 'restricted' : patientIndex === 11 ? 'blocked' : 'active';
    user.accessRestrictions = patientIndex === 10 ? ['appointment_booking'] : [];
    user.moderationReason = patientIndex === 10 ? 'Temporary booking limit after unusually frequent requests.' : patientIndex === 11 ? 'Blocked demo account for trust and safety workflow testing.' : '';
    user.riskScore = patientIndex === 11 ? 88 : patientIndex === 10 ? 64 : patientIndex > 7 ? 38 : 8 + patientIndex * 2;
    user.riskLevel = patientIndex === 11 ? 'critical' : patientIndex === 10 ? 'high' : patientIndex > 7 ? 'medium' : 'low';
    await user.save();
    await PatientProfile.findOneAndUpdate(
      { user: user._id },
      { user: user._id, dob: new Date(p.dob), gender: p.gender, address: p.address },
      { upsert: true, setDefaultsOnInsert: true }
    );
    patientUsers.push(user);
  }

  const doctorUsers = [];
  const doctorProfileByUserId = new Map();
  for (let doctorIndex = 0; doctorIndex < DOCTORS.length; doctorIndex += 1) {
    const d = DOCTORS[doctorIndex];
    const email = d.email.toLowerCase();
    let user = await User.findOne({ email });
    if (!user) {
      const passwordHash = await bcrypt.hash(d.password, 10);
      user = await User.create({ name: d.name, email, passwordHash, phone: d.phone, role: 'doctor' });
      console.log(`Created doctor: ${email}`);
    }
    user.phone = user.phone || d.phone;
    user.location = LOCATIONS[doctorIndex];
    user.accountStatus = 'active';
    user.riskScore = doctorIndex === 2 ? 32 : 5 + doctorIndex * 4;
    user.riskLevel = doctorIndex === 2 ? 'medium' : 'low';
    await user.save();

    const doctorProfile = await DoctorProfile.findOneAndUpdate(
      { user: user._id },
      {
        user: user._id,
        hospital: hospitalUser._id,
        specialty: d.specialty,
        experienceYears: d.experienceYears,
        consultationFee: d.consultationFee,
        clinicName: d.clinicName,
        clinicAddress: d.clinicAddress,
        workingHours: d.workingHours,
        bio: d.bio,
        verified: true,
        status: 'active',
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    doctorUsers.push(user);
    doctorProfileByUserId.set(user._id.toString(), doctorProfile._id);
  }
  console.log(`${doctorUsers.length} doctor profiles filled out.`);

  const staffUsers = [];
  for (let staffIndex = 0; staffIndex < STAFF.length; staffIndex += 1) {
    const s = STAFF[staffIndex];
    const email = s.email.toLowerCase();
    let user = await User.findOne({ email });
    if (!user) {
      const passwordHash = await bcrypt.hash(s.password, 10);
      user = await User.create({ name: s.name, email, passwordHash, phone: s.phone, role: 'staff' });
      console.log(`Created staff: ${email}`);
    }
    user.phone = user.phone || s.phone;
    user.location = LOCATIONS[staffIndex % 4];
    user.accountStatus = staffIndex === 3 ? 'restricted' : 'active';
    user.accessRestrictions = staffIndex === 3 ? ['user_management', 'billing'] : [];
    user.moderationReason = staffIndex === 3 ? 'Role-limited nurse account for access-control UX testing.' : '';
    user.riskScore = staffIndex === 3 ? 35 : 7 + staffIndex;
    user.riskLevel = staffIndex === 3 ? 'medium' : 'low';
    await user.save();

    const staffProfile = await StaffProfile.findOneAndUpdate(
      { user: user._id },
      { user: user._id, hospital: hospitalUser._id, staffRole: s.staffRole, permissions: s.permissions },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    staffUsers.push({ user, staffRole: s.staffRole, permissions: s.permissions, staffProfileId: staffProfile._id });
  }
  console.log(`${staffUsers.length} staff profiles filled out.`);

  const extraFacilityUsers = [];
  for (let facilityIndex = 0; facilityIndex < EXTRA_FACILITIES.length; facilityIndex += 1) {
    const [name, email, profileType, city, state, country, region, bedCapacity] = EXTRA_FACILITIES[facilityIndex];
    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({ name, email, passwordHash: await bcrypt.hash('Hospital@123', 10), role: 'hospital' });
    }
    user.location = { city, state, country, region };
    user.accountStatus = facilityIndex === 5 ? 'restricted' : facilityIndex === 6 ? 'blocked' : 'active';
    user.accessRestrictions = facilityIndex === 5 ? ['user_management'] : [];
    user.moderationReason = facilityIndex === 5 ? 'Pending operational document review.' : facilityIndex === 6 ? 'Demo blocked facility for moderation testing.' : '';
    user.riskScore = facilityIndex === 6 ? 91 : facilityIndex === 5 ? 58 : 10 + facilityIndex * 3;
    user.riskLevel = facilityIndex === 6 ? 'critical' : facilityIndex === 5 ? 'medium' : 'low';
    await user.save();
    await HospitalProfile.findOneAndUpdate(
      { user: user._id },
      { user: user._id, profileType, name, address: `${20 + facilityIndex} Health Avenue, ${city}`, departments: profileType === 'hospital' ? ['Emergency', 'Cardiology', 'General Medicine'] : ['General Medicine', 'Diagnostics'], bedCapacity, verified: facilityIndex !== 6 },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    extraFacilityUsers.push(user);
  }
  console.log(`${extraFacilityUsers.length} additional facility profiles filled out.`);

  const timelineUsers = [hospitalUser, ...(adminUser ? [adminUser] : []), ...extraFacilityUsers, ...patientUsers, ...doctorUsers, ...staffUsers.map((staff) => staff.user)];
  for (let timelineIndex = 0; timelineIndex < timelineUsers.length; timelineIndex += 1) {
    const joinedAt = new Date(Date.now() - (timelineIndex * 4 + 2) * 86400000);
    const lastLoginAt = new Date(Date.now() - (timelineIndex % 12) * 9 * 3600000);
    await User.collection.updateOne(
      { _id: timelineUsers[timelineIndex]._id },
      { $set: { createdAt: joinedAt, lastLoginAt, loginCount: 3 + timelineIndex * 2 } }
    );
  }

  // The manager persona is the one with manage_doctors/manage_staff, so
  // "onboarding" activity (creating doctors/staff) reads as her doing it.
  const managerStaff = staffUsers.find((s) => s.permissions.includes('manage_staff')) || staffUsers[0];

  function pickActorForPermission(permission) {
    const candidates = staffUsers.filter((s) => s.permissions.includes(permission));
    if (candidates.length === 0) return { user: hospitalUser, actorRole: 'hospital' };
    return { user: randomFrom(candidates).user, actorRole: 'staff' };
  }

  // Clear previous demo appointments (and their activity logs) for this
  // hospital so the script is re-runnable without piling up duplicates.
  // Scoped to `hospital`, not `doctor`, because unassigned inbox requests
  // have doctor: null and would otherwise survive every re-run.
  await Appointment.deleteMany({ hospital: hospitalUser._id });
  await ActivityLog.deleteMany({ hospital: hospitalUser._id });
  await Notification.deleteMany({ recipient: { $in: timelineUsers.map((user) => user._id) } });
  await SecurityEvent.deleteMany({ user: { $in: timelineUsers.map((user) => user._id) } });
  await AdminAuditLog.deleteMany({});
  console.log('Cleared existing demo appointments, activity logs, and notifications.');

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const appointments = [];
  const usedSlots = new Map();

  function claimSlot(doctorId, dateKey) {
    const key = `${doctorId}|${dateKey}`;
    if (!usedSlots.has(key)) usedSlots.set(key, new Set());
    const used = usedSlots.get(key);
    let slot = randomFrom(TIME_SLOTS);
    let attempts = 0;
    while (used.has(slot) && attempts < TIME_SLOTS.length) {
      slot = randomFrom(TIME_SLOTS);
      attempts += 1;
    }
    used.add(slot);
    return slot;
  }

  for (const doctorUser of doctorUsers) {
    // Each doctor sees a random subset of the shared patient pool, so not
    // every doctor's roster looks identical.
    const roster = shuffle(patientUsers).slice(0, randomInt(6, patientUsers.length));
    for (const patient of roster) {
      const visitCount = randomInt(1, 4);
      for (let i = 0; i < visitCount; i += 1) {
        // spread visits from 75 days ago to 21 days in the future
        const offset = randomInt(-75, 21);
        const date = new Date(today);
        date.setDate(date.getDate() + offset);
        const dateKey = toDateKey(date);
        const timeSlot = claimSlot(doctorUser._id.toString(), dateKey);

        let status;
        if (offset < -3) {
          status = randomFrom(['completed', 'completed', 'completed', 'cancelled', 'rejected']);
        } else if (offset < 0) {
          status = randomFrom(['completed', 'completed', 'cancelled']);
        } else if (offset === 0) {
          status = randomFrom(['confirmed', 'pending']);
        } else {
          status = randomFrom(['pending', 'confirmed', 'confirmed']);
        }

        appointments.push({
          patient: patient._id,
          hospital: hospitalUser._id,
          doctor: doctorUser._id,
          date: dateKey,
          timeSlot,
          type: 'clinic',
          status,
          notes: randomFrom(NOTES_POOL),
        });
      }
    }
  }

  // On top of the historical/confirmed visits above, seed a realistic
  // hospital inbox: untagged requests waiting to be assigned a doctor,
  // patient-tagged requests waiting to be accepted/rejected, and requests
  // the front desk already assigned but hasn't confirmed yet. Without these
  // the Appointments UI's "Needs Action" flows have nothing to demo.
  const inboxPatients = shuffle(patientUsers);
  let inboxPatientIndex = 0;
  function nextInboxPatient() {
    const patient = inboxPatients[inboxPatientIndex % inboxPatients.length];
    inboxPatientIndex += 1;
    return patient;
  }
  function futureDateKey(maxDaysOut) {
    const date = new Date(today);
    date.setDate(date.getDate() + randomInt(0, maxDaysOut));
    return toDateKey(date);
  }

  const UNTAGGED_PENDING_COUNT = 6;
  const TAGGED_PENDING_COUNT = 4;
  const ASSIGNED_AWAITING_ACCEPT_COUNT = 3;

  for (let i = 0; i < UNTAGGED_PENDING_COUNT; i += 1) {
    appointments.push({
      patient: nextInboxPatient()._id,
      hospital: hospitalUser._id,
      doctor: null,
      requestedDoctor: null,
      date: futureDateKey(10),
      timeSlot: randomFrom(TIME_SLOTS),
      type: 'clinic',
      status: 'pending',
      notes: randomFrom(NOTES_POOL),
    });
  }

  for (let i = 0; i < TAGGED_PENDING_COUNT; i += 1) {
    const doctorUser = randomFrom(doctorUsers);
    appointments.push({
      patient: nextInboxPatient()._id,
      hospital: hospitalUser._id,
      doctor: doctorUser._id,
      requestedDoctor: doctorUser._id,
      date: futureDateKey(10),
      timeSlot: randomFrom(TIME_SLOTS),
      type: 'clinic',
      status: 'pending',
      notes: randomFrom(NOTES_POOL),
    });
  }

  for (let i = 0; i < ASSIGNED_AWAITING_ACCEPT_COUNT; i += 1) {
    const doctorUser = randomFrom(doctorUsers);
    appointments.push({
      patient: nextInboxPatient()._id,
      hospital: hospitalUser._id,
      doctor: doctorUser._id,
      requestedDoctor: null,
      date: futureDateKey(10),
      timeSlot: randomFrom(TIME_SLOTS),
      type: 'clinic',
      status: 'assigned',
      notes: randomFrom(NOTES_POOL),
    });
  }

  // Guaranteed lifecycle coverage for the advertised patient/doctor logins.
  // This keeps every status and detail tab testable even when the randomized
  // history above happens not to produce a particular state.
  const lifecycleStatuses = ['pending', 'assigned', 'confirmed', 'completed', 'cancelled', 'rejected', 'blocked'];
  lifecycleStatuses.forEach((status, index) => {
    const date = new Date(today);
    date.setDate(date.getDate() + index - 4);
    appointments.push({
      patient: patientUsers[0]._id,
      hospital: hospitalUser._id,
      doctor: status === 'pending' ? null : doctorUsers[0]._id,
      requestedDoctor: status === 'rejected' || status === 'blocked' ? doctorUsers[0]._id : null,
      date: toDateKey(date),
      timeSlot: TIME_SLOTS[index],
      type: 'clinic',
      status,
      notes: `Deterministic ${status} appointment for complete UX testing.`,
    });
  });

  let completedRecordIndex = 0;
  for (const appointment of appointments) {
    if (appointment.status !== 'completed') continue;
    const invoiceStatus = ['pending', 'paid', 'overdue'][completedRecordIndex % 3];
    appointment.consultation = {
      diagnosis: completedRecordIndex % 2 ? 'Post-operative recovery review' : 'Routine follow-up examination',
      medicines: [
        { name: 'Paracetamol', dosage: '500 mg', frequency: 'Twice daily', duration: '5 days' },
        { name: 'Vitamin D3', dosage: '1000 IU', frequency: 'Once daily', duration: '30 days' },
      ],
      precautions: 'Stay hydrated, avoid strenuous activity, and return if symptoms worsen.',
      summary: 'Patient is recovering well. Continue medication and schedule a follow-up if needed.',
      updatedAt: new Date(),
    };
    appointment.attachments = [{
      name: completedRecordIndex % 2 ? 'Prescription.pdf' : 'Lab-report.pdf',
      url: '/uploads/demo-medical-document.pdf',
      mimeType: 'application/pdf', size: 184320,
      type: completedRecordIndex % 2 ? 'prescription' : 'report', uploadedAt: new Date(),
    }];
    appointment.invoice = {
      items: [
        { description: 'Consultation fee', amount: 900 },
        { description: 'Diagnostic review', amount: 350 },
      ],
      totalAmount: 1250,
      status: invoiceStatus,
      issuedDate: new Date(Date.now() - 3 * 86400000),
      dueDate: new Date(Date.now() + (invoiceStatus === 'overdue' ? -2 : 7) * 86400000),
      paidAt: invoiceStatus === 'paid' ? new Date(Date.now() - 86400000) : undefined,
      notes: 'Demo invoice seeded to test billing status and detail views.',
    };
    completedRecordIndex += 1;
  }

  const insertedAppointments = await Appointment.insertMany(appointments);
  console.log(`Created ${insertedAppointments.length} appointments across ${doctorUsers.length} doctors and ${patientUsers.length} patients.`);

  // Reconstruct plausible staff activity behind those appointments: whoever
  // has the matching permission "did" the assign/accept/reject/block step
  // implied by each appointment's final status.
  const patientById = new Map(patientUsers.map((p) => [p._id.toString(), p]));
  const doctorById = new Map(doctorUsers.map((d) => [d._id.toString(), d]));
  const activityLogs = [];

  for (const appt of insertedAppointments) {
    const patientName = patientById.get(appt.patient.toString())?.name || 'a patient';
    const doctorName = appt.doctor ? doctorById.get(appt.doctor.toString())?.name || 'a doctor' : null;

    // Only untagged requests go through staff assignment — patient-tagged
    // requests and still-unassigned inbox requests never get this log.
    const wasStaffAssigned = Boolean(appt.doctor) && !appt.requestedDoctor;
    if (wasStaffAssigned && Math.random() < 0.7) {
      const { user, actorRole } = pickActorForPermission('assign_doctor');
      activityLogs.push({
        hospital: hospitalUser._id,
        actor: user._id,
        actorName: user.name,
        actorRole,
        action: 'assign_doctor',
        description: `Assigned ${doctorName} to ${patientName}'s appointment request`,
        targetType: 'appointment',
        targetId: appt._id,
      });
    }

    if (['confirmed', 'completed'].includes(appt.status)) {
      const { user, actorRole } = pickActorForPermission('accept_appointment');
      activityLogs.push({
        hospital: hospitalUser._id,
        actor: user._id,
        actorName: user.name,
        actorRole,
        action: 'accept_appointment',
        description: `Accepted ${patientName}'s appointment with ${doctorName}`,
        targetType: 'appointment',
        targetId: appt._id,
      });
    } else if (appt.status === 'rejected') {
      const { user, actorRole } = pickActorForPermission('reject_appointment');
      activityLogs.push({
        hospital: hospitalUser._id,
        actor: user._id,
        actorName: user.name,
        actorRole,
        action: 'reject_appointment',
        description: `Rejected ${patientName}'s appointment request`,
        targetType: 'appointment',
        targetId: appt._id,
      });
    }
  }

  // Onboarding activity: the manager persona "created" every doctor/staff on
  // the roster. Since ActivityLog is fully cleared and rebuilt each run (see
  // above), this covers the full roster rather than just newly-created
  // records, so re-running the script keeps producing rich demo data.
  for (let i = 0; i < DOCTORS.length; i += 1) {
    const user = doctorUsers[i];
    activityLogs.push({
      hospital: hospitalUser._id,
      actor: managerStaff.user._id,
      actorName: managerStaff.user.name,
      actorRole: 'staff',
      action: 'create_doctor',
      description: `Added ${user.name} to the roster (${DOCTORS[i].specialty})`,
      targetType: 'doctor',
      targetId: doctorProfileByUserId.get(user._id.toString()),
    });
  }
  for (const staff of staffUsers) {
    if (staff.user._id.equals(managerStaff.user._id)) continue; // she didn't onboard herself
    activityLogs.push({
      hospital: hospitalUser._id,
      actor: managerStaff.user._id,
      actorName: managerStaff.user.name,
      actorRole: 'staff',
      action: 'create_staff',
      description: `Added ${staff.user.name} as ${staff.staffRole}`,
      targetType: 'staff',
      targetId: staff.staffProfileId,
    });
  }

  // Guaranteed coverage: the random simulation above can (by chance) skip an
  // action type or never let the hospital owner act directly, which leaves
  // the Activity Logs page unable to demo every filter combination. Force
  // one entry per action type from both an owner login and a staff login.
  const coverageAppointment = insertedAppointments[0];
  const coveragePatientName = patientById.get(coverageAppointment.patient.toString())?.name || 'a patient';
  const coverageDoctorUser = doctorUsers[0];
  const coverageDoctorProfileId = doctorProfileByUserId.get(coverageDoctorUser._id.toString());
  const coverageStaff = staffUsers[0];

  for (const { user, actorRole } of [
    { user: hospitalUser, actorRole: 'hospital' },
    { user: coverageStaff.user, actorRole: 'staff' },
  ]) {
    activityLogs.push(
      {
        hospital: hospitalUser._id,
        actor: user._id,
        actorName: user.name,
        actorRole,
        action: 'create_doctor',
        description: `Added ${coverageDoctorUser.name} to the roster (${DOCTORS[0].specialty})`,
        targetType: 'doctor',
        targetId: coverageDoctorProfileId,
      },
      {
        hospital: hospitalUser._id,
        actor: user._id,
        actorName: user.name,
        actorRole,
        action: 'create_staff',
        description: `Added ${coverageStaff.user.name} as ${coverageStaff.staffRole}`,
        targetType: 'staff',
        targetId: coverageStaff.staffProfileId,
      },
      {
        hospital: hospitalUser._id,
        actor: user._id,
        actorName: user.name,
        actorRole,
        action: 'assign_doctor',
        description: `Assigned ${coverageDoctorUser.name} to ${coveragePatientName}'s appointment request`,
        targetType: 'appointment',
        targetId: coverageAppointment._id,
      },
      {
        hospital: hospitalUser._id,
        actor: user._id,
        actorName: user.name,
        actorRole,
        action: 'accept_appointment',
        description: `Accepted ${coveragePatientName}'s appointment with ${coverageDoctorUser.name}`,
        targetType: 'appointment',
        targetId: coverageAppointment._id,
      },
      {
        hospital: hospitalUser._id,
        actor: user._id,
        actorName: user.name,
        actorRole,
        action: 'reject_appointment',
        description: `Rejected ${coveragePatientName}'s appointment request`,
        targetType: 'appointment',
        targetId: coverageAppointment._id,
      },
      {
        hospital: hospitalUser._id,
        actor: user._id,
        actorName: user.name,
        actorRole,
        action: 'block_appointment',
        description: `Blocked ${coveragePatientName}'s appointment request`,
        targetType: 'appointment',
        targetId: coverageAppointment._id,
      }
    );
  }

  await ActivityLog.insertMany(activityLogs);
  console.log(`Created ${activityLogs.length} activity log entries across ${staffUsers.length} staff members.`);

  const demoPatient = patientUsers[0];
  const appointmentFor = (status, patientId = null, doctorId = null) => insertedAppointments.find((appointment) =>
    appointment.status === status
    && (!patientId || String(appointment.patient) === String(patientId))
    && (!doctorId || String(appointment.doctor) === String(doctorId)))
    || insertedAppointments[0];
  const sampleConfirmed = appointmentFor('confirmed', demoPatient._id);
  const sampleCompleted = appointmentFor('completed', demoPatient._id);
  const samplePending = appointmentFor('pending');
  const samplePatient = demoPatient;
  const sampleDoctor = doctorById.get(sampleConfirmed.doctor?.toString()) || doctorUsers[0];
  const commonDetails = (appointment, extra = {}) => ({
    date: appointment.date,
    timeSlot: appointment.timeSlot,
    status: appointment.status,
    patientName: patientById.get(appointment.patient.toString())?.name,
    doctorName: appointment.doctor ? doctorById.get(appointment.doctor.toString())?.name : null,
    hospitalName: hospitalUser.name,
    ...extra,
  });
  const demoNotifications = [];
  let notificationSequence = 0;
  const addNotification = (notification) => {
    const createdAt = new Date(Date.now() - notificationSequence * 42 * 60000);
    notificationSequence += 1;
    demoNotifications.push({ createdAt, updatedAt: createdAt, ...notification });
  };
  const appointmentNotification = (recipient, actor, appointment, data) => {
    const { details = {}, ...notification } = data;
    addNotification({
      recipient, actor, ...notification, details: commonDetails(appointment, details),
      entityType: 'appointment', entityId: appointment._id,
    });
  };

  const patientEvents = [
    ['appointment_requested', 'Appointment request submitted', 'Your appointment request was sent to the facility.', 'appointment', 'normal', samplePending, '/patient/appointments'],
    ['doctor_assigned', 'Doctor assigned', `${sampleDoctor.name} was assigned to your request.`, 'appointment', 'normal', appointmentFor('assigned', demoPatient._id), '/patient/appointments'],
    ['appointment_confirmed', 'Appointment confirmed', `Your appointment with ${sampleDoctor.name} is confirmed.`, 'appointment', 'high', sampleConfirmed, '/patient/appointments'],
    ['appointment_rejected', 'Appointment request declined', 'The facility could not accept this appointment request.', 'appointment', 'high', appointmentFor('rejected', demoPatient._id), '/patient/appointments'],
    ['appointment_blocked', 'Appointment request blocked', 'This request was blocked. Contact the facility for assistance.', 'appointment', 'urgent', appointmentFor('blocked', demoPatient._id), '/patient/appointments'],
    ['appointment_cancelled', 'Appointment cancelled', 'Your appointment cancellation was recorded.', 'appointment', 'normal', appointmentFor('cancelled', demoPatient._id), '/patient/appointments'],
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
    samplePatient._id, index > 6 && index < 14 ? sampleDoctor._id : hospitalUser._id, appointment,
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
    hospitalUser._id, index < 3 ? samplePatient._id : managerStaff.user._id, index === 0 ? samplePending : sampleConfirmed,
    { type, title, message, category, priority, actionUrl: category === 'appointment' ? '/hospital/appointments' : category === 'account' ? '/hospital/staff' : '/hospital', readAt: index % 5 === 0 ? new Date() : null },
  ));

  for (const staff of staffUsers) {
    hospitalEvents.slice(0, 14).forEach(([type, title, message, category, priority], index) => appointmentNotification(
      staff.user._id, index < 3 ? samplePatient._id : hospitalUser._id, index === 0 ? samplePending : sampleConfirmed,
      { type, title, message, category, priority, actionUrl: category === 'appointment' ? '/hospital/appointments' : '/hospital',
        readAt: index % 4 === 0 ? new Date() : null, details: { staffRole: staff.staffRole } },
    ));
  }

  for (const doctor of doctorUsers) {
    const doctorConfirmed = appointmentFor('confirmed', null, doctor._id);
    const doctorCompleted = appointmentFor('completed', null, doctor._id);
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
      doctor._id, hospitalUser._id, appointment,
      { type, title, message, category, priority, actionUrl: category === 'appointment' ? '/doctor/appointments' : category === 'account' ? '/doctor/profile' : '/doctor/patients', readAt: index % 5 === 0 ? new Date() : null,
        details: category === 'billing' ? { totalAmount: 1250, invoiceStatus: type === 'invoice_paid' ? 'paid' : 'pending' } : category === 'medical' ? { diagnosis: 'Routine follow-up examination', medicinesCount: 2, fileName: type === 'document_uploaded' ? 'Prescription.pdf' : undefined } : {} },
    ));
  }
  if (adminUser) {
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
      recipient: adminUser._id, actor: hospitalUser._id, type, title, message, category, priority,
      details: { facilityName: hospitalUser.name, email: hospitalUser.email, status: index % 2 ? 'requires review' : 'active' },
      entityType: 'user', entityId: hospitalUser._id, actionUrl: '/admin', readAt: index % 5 === 0 ? new Date() : null,
    }));
  }
  await Notification.insertMany(demoNotifications);
  console.log(`Created ${demoNotifications.length} role-specific notifications.`);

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
  const seededSecurityEvents = securityTemplates.map(([type, severity, status, score, title, signals], index) => ({
    user: securitySubjects[index % securitySubjects.length]._id,
    type, severity, status, score, title,
    description: `Automated and behavioral monitoring identified ${signals.length} signals requiring ${status === 'open' ? 'review' : status}.`,
    signals,
    evidence: { appointmentVelocity: 3 + index, rejectedRequests: index % 5, confidence: score },
    reviewedBy: ['resolved', 'dismissed', 'investigating'].includes(status) ? adminUser?._id : null,
    reviewedAt: ['resolved', 'dismissed', 'investigating'].includes(status) ? new Date(Date.now() - index * 3600000) : null,
    resolutionNote: status === 'resolved' ? 'Reviewed and mitigated; continued monitoring enabled.' : status === 'dismissed' ? 'False positive after manual profile review.' : '',
    createdAt: new Date(Date.now() - index * 6 * 3600000),
  }));
  await SecurityEvent.insertMany(seededSecurityEvents);

  if (adminUser) {
    const auditActions = [
      ['run_risk_detection', 'platform', null, 'Completed automated trust and safety scan'],
      ['update_user_access', 'user', patientUsers[10]._id, `Restricted booking access for ${patientUsers[10].email}`],
      ['block_user', 'user', patientUsers[11]._id, `Blocked high-risk profile ${patientUsers[11].email}`],
      ['review_security_event', 'security_event', null, 'Resolved unusual sign-in investigation'],
      ['create_hospital', 'hospital', extraFacilityUsers[0]._id, `Created facility profile for ${extraFacilityUsers[0].name}`],
      ['verify_facility', 'hospital', extraFacilityUsers[1]._id, `Verified ${extraFacilityUsers[1].name}`],
      ['verify_doctor', 'doctor', doctorUsers[0]._id, `Verified ${doctorUsers[0].name}`],
      ['update_user_access', 'user', staffUsers[3].user._id, `Limited billing access for ${staffUsers[3].user.name}`],
      ['review_security_event', 'security_event', null, 'Dismissed false-positive profile signal'],
      ['export_analytics', 'platform', null, 'Reviewed 90-day growth and location analytics'],
      ['update_facility', 'hospital', extraFacilityUsers[5]._id, `Placed ${extraFacilityUsers[5].name} under document review`],
      ['system_review', 'platform', null, 'Completed weekly administrator oversight review'],
    ];
    await AdminAuditLog.insertMany(auditActions.map(([action, targetType, targetId, description], index) => ({
      admin: adminUser._id, action, targetType, targetId, description,
      metadata: { source: 'demo_seed', sequence: index + 1 },
      createdAt: new Date(Date.now() - index * 8 * 3600000),
    })));
  }
  console.log(`Created ${seededSecurityEvents.length} security events and 12 admin audit entries.`);

  console.log('Demo seed complete.');
  return true;
}

export { seedDemo };

if (process.argv[1] && process.argv[1].endsWith('seedDemo.js')) {
  seedDemo()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
