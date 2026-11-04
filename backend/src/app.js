import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/authRoutes.js';
import doctorRoutes from './routes/doctorRoutes.js';
import appointmentRoutes from './routes/appointmentRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import hospitalRoutes from './routes/hospitalRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import pgRoutes from './pg/routes/index.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();

app.set('trust proxy', 1);

// Production allowed origins: set CLIENT_ORIGIN on Railway for the primary
// deployment URL (e.g. https://zoheaca-saas-two.vercel.app). Use the
// comma-separated CLIENT_ORIGINS for additional origins such as the
// production custom domain once it is live (https://zoheaca.com,
// https://www.zoheaca.com). In development any http://localhost:<port> is
// additionally allowed; that bypass is disabled when NODE_ENV=production.
const extraOrigins = process.env.CLIENT_ORIGINS
  ? process.env.CLIENT_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean)
  : [];

const allowedOrigins = [
  process.env.CLIENT_ORIGIN,   // primary production URL (Vercel deployment)
  ...extraOrigins,              // additional production domains, comma-separated
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://localhost:5176',
].filter(Boolean);

app.use(helmet());
app.use(cors({
  origin: (origin, callback) => {
    // Allow server-to-server / same-origin requests (no Origin header).
    if (!origin) return callback(null, true);
    // Dev convenience: any localhost port is allowed outside production.
    const isDevLocalhost = process.env.NODE_ENV !== 'production' && /^http:\/\/localhost(:\d+)?$/.test(origin);
    if (isDevLocalhost || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    const err = new Error('Not allowed by CORS');
    err.status = 403;
    return callback(err);
  },
  credentials: true,           // required for withCredentials cookie sends
  // Explicitly allow the preflight OPTIONS method so browsers can
  // successfully complete the CORS handshake before the actual request.
  methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Client'],
}));
// The verify callback stashes the untouched byte buffer on req.rawBody
// alongside the normal parsed req.body — needed by the WhatsApp webhook
// signature checks (HMAC over raw bytes), which the parsed JSON can't
// reproduce byte-for-byte. Adding this doesn't change parsing behavior or
// req.body for any other route.
app.use(express.json({ verify: (req, res, buf) => { req.rawBody = buf; } }));
app.use(cookieParser());
// Medical attachments are never served statically — see
// GET /api/appointments/:id/attachments/:attachmentId/file, which enforces
// the same ownership rules as the rest of the appointment API.

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/auth', authRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/hospital', hospitalRoutes);
app.use('/api/notifications', notificationRoutes);

// PostgreSQL/Prisma auth + RBAC (Phase 3) — additive, not yet the live
// datasource for the frontend. See backend/src/pg/routes/index.js.
app.use('/api/pg', pgRoutes);

app.use(errorHandler);

export default app;
