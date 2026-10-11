import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { connectDB } from './config/db.js';
import User from './models/User.js';
import PatientProfile from './models/PatientProfile.js';
import DoctorProfile from './models/DoctorProfile.js';
import HospitalProfile from './models/HospitalProfile.js';
import StaffProfile from './models/StaffProfile.js';

// Doctors and staff have no independent account — they're provisioned by a
// hospital — so the hospital test user must be seeded before either of them.
const TEST_USERS = [
  { name: 'Alex Johnson', email: 'patient@zoheaca.com', password: 'Patient@123', role: 'patient' },
  { name: 'Central City Clinic', email: 'hospital@zoheaca.com', password: 'Hospital@123', role: 'hospital' },
  { name: 'Dr. Sarah Johnson', email: 'doctor@zoheaca.com', password: 'Doctor@123', role: 'doctor' },
  { name: 'Reception Rita', email: 'staff@zoheaca.com', password: 'Staff@123', role: 'staff' },
  { name: 'Zoheaca Admin', email: 'admin@zoheaca.com', password: 'Admin@123', role: 'admin' },
];

export async function runSeed() {
  let hospitalUserId = null;

  for (const entry of TEST_USERS) {
    const email = entry.email.toLowerCase();
    let user = await User.findOne({ email });

    if (!user) {
      const passwordHash = await bcrypt.hash(entry.password, 10);
      user = await User.create({ name: entry.name, email, passwordHash, role: entry.role });
      console.log(`Created ${entry.role} user: ${email}`);
    } else {
      user.passwordHash = await bcrypt.hash(entry.password, 10);
      await user.save();
      console.log(`Already exists: ${email}`);
    }

    if (entry.role === 'patient') {
      await PatientProfile.findOneAndUpdate(
        { user: user._id },
        { user: user._id },
        { upsert: true }
      );
    }

    if (entry.role === 'hospital') {
      hospitalUserId = user._id;
      await HospitalProfile.findOneAndUpdate(
        { user: user._id },
        {
          user: user._id,
          profileType: 'clinic',
          name: 'Central City Clinic',
          address: '221B Baker Street, Central City',
          verified: true,
        },
        { upsert: true }
      );
    }

    if (entry.role === 'doctor') {
      await DoctorProfile.findOneAndUpdate(
        { user: user._id },
        {
          user: user._id,
          hospital: hospitalUserId,
          specialty: 'General Surgery',
          experienceYears: 8,
          consultationFee: 500,
          clinicName: 'Central City Clinic',
          clinicAddress: '221B Baker Street, Central City',
          verified: true,
        },
        { upsert: true }
      );
    }

    if (entry.role === 'staff') {
      await StaffProfile.findOneAndUpdate(
        { user: user._id },
        {
          user: user._id,
          hospital: hospitalUserId,
          staffRole: 'receptionist',
          permissions: ['assign_doctor', 'accept_appointment', 'reject_appointment', 'block_appointment'],
        },
        { upsert: true }
      );
    }
  }

  console.log('Seed complete.');
}

if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  connectDB()
    .then(() => runSeed())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

