import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './src/models/User.js';
import DoctorProfile from './src/models/DoctorProfile.js';
import bcrypt from 'bcryptjs';

dotenv.config();

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  
  // Create a mock hospital user if none exists
  let hospital = await User.findOne({ email: 'hospital@mock.com' });
  if (!hospital) {
    hospital = await User.create({
      name: 'Mock Hospital',
      email: 'hospital@mock.com',
      passwordHash: await bcrypt.hash('password123', 10),
      role: 'hospital',
    });
  }

  const doctorsData = [
    {
      name: 'Dr. Sarah Jenkins',
      email: 'sarah.jenkins@mock.com',
      specialty: 'Cardiologist',
      experienceYears: 12,
      consultationFee: 1500,
      clinicName: 'Metro General Hospital',
      clinicAddress: '123 Health Ave, Downtown',
      bio: 'Dr. Jenkins is a renowned cardiologist specializing in heart failure and structural heart disease.',
    },
    {
      name: 'Dr. Michael Chen',
      email: 'michael.chen@mock.com',
      specialty: 'Neurologist',
      experienceYears: 15,
      consultationFee: 1800,
      clinicName: 'Metro General Hospital',
      clinicAddress: '123 Health Ave, Downtown',
      bio: 'Dr. Chen brings 15 years of experience treating complex neurological disorders.',
    },
    {
      name: 'Dr. Emily Carter',
      email: 'emily.carter@mock.com',
      specialty: 'Dermatologist',
      experienceYears: 8,
      consultationFee: 1200,
      clinicName: 'Metro General Hospital',
      clinicAddress: '123 Health Ave, Downtown',
      bio: 'Dr. Carter is passionate about skin health, aesthetic dermatology, and treating severe acne.',
    }
  ];

  for (const docData of doctorsData) {
    let user = await User.findOne({ email: docData.email });
    if (!user) {
      user = await User.create({
        name: docData.name,
        email: docData.email,
        passwordHash: await bcrypt.hash('password123', 10),
        role: 'doctor',
      });

      await DoctorProfile.create({
        user: user._id,
        hospital: hospital._id,
        specialty: docData.specialty,
        experienceYears: docData.experienceYears,
        consultationFee: docData.consultationFee,
        clinicName: docData.clinicName,
        clinicAddress: docData.clinicAddress,
        bio: docData.bio,
        verified: true,
        status: 'active',
        workingHours: [
          { day: 'mon', start: '09:00 AM', end: '05:00 PM' },
          { day: 'wed', start: '10:00 AM', end: '04:00 PM' },
        ]
      });
    }
  }

  console.log('Mock doctors seeded successfully.');
  process.exit(0);
}

seed().catch(err => {
  console.error(err);
  process.exit(1);
});
