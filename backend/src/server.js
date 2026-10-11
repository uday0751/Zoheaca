import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';
import User from './models/User.js';
import { runSeed } from './seed.js';
import { ensurePgDemoAccounts } from '../prisma/seed.js';

// JWT_SECRET signs every access token for both the Mongo and PostgreSQL
// auth systems (see src/utils/jwt.js and src/pg/utils/tokens.js) — a weak
// or default value lets anyone forge a valid token for any user/role.
// backend/.env.example ships the literal placeholder below (it has to, so
// the file is useful as a template); the one real danger is that
// placeholder getting copy-pasted straight into a production .env. Fail
// fast rather than boot into a silently-forgeable deployment.
const INSECURE_JWT_SECRETS = ['change-me-in-production', 'supersecretdevkeyzoheaca2026'];
if (process.env.NODE_ENV === 'production') {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32 || INSECURE_JWT_SECRETS.includes(secret)) {
    console.error('Refusing to start: JWT_SECRET is missing, too short, or still set to a known placeholder value. Set a real, unique, high-entropy secret before running in production.');
    process.exit(1);
  }
}

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
  // Ensure PostgreSQL operational demo accounts exist and are valid for all portals
  ensurePgDemoAccounts().catch((pgErr) => {
    console.error('[PostgreSQL] Demo account initialization error:', pgErr.message);
  });
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use.`);
  } else {
    console.error('Server error:', err);
  }
  process.exit(1);
});

connectDB()
  .then(async () => {
    console.log('Database connected successfully.');

    // Auto-seeding demo accounts (with publicly-known credentials) is a dev
    // convenience only. In production it must be explicitly opted into,
    // otherwise a fresh deploy would silently seed admin@zoheaca.com/Admin@123.
    const seedingAllowed = process.env.NODE_ENV !== 'production' || process.env.ALLOW_AUTO_SEED === 'true';
    if (!seedingAllowed) {
      console.log('Skipping auto-seed (production, ALLOW_AUTO_SEED not set to true).');
      return;
    }

    try {
      const userCount = await User.countDocuments();
      if (userCount === 0) {
        console.log('No users found in database. Seeding initial accounts...');
        await runSeed();
      }
      const { default: Appointment } = await import('./models/Appointment.js');
      const apptCount = await Appointment.countDocuments();
      if (apptCount === 0) {
        console.log('No appointments found. Seeding full demo appointments & clinical roster...');
        const { seedDemo } = await import('./seedDemo.js');
        await seedDemo();
      }
    } catch (seedErr) {
      console.error('Auto-seed failed:', seedErr);
    }
  })
  .catch((err) => {
    console.error('Failed to connect to MongoDB', err);
  });


