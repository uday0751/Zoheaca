import { Router } from 'express';
import authRoutes from './authRoutes.js';
import orgRoutes from './orgRoutes.js';
import userRoutes from './userRoutes.js';
import doctorRoutes from './doctorRoutes.js';
import hospitalRoutes from './hospitalRoutes.js';
import adminRoutes from './adminRoutes.js';
import patientRoutes from './patientRoutes.js';
import appointmentRoutes from './appointmentRoutes.js';
import documentRoutes from './documentRoutes.js';
import notificationRoutes from './notificationRoutes.js';
import messagingRoutes from './messagingRoutes.js';
import whatsappRoutes from './whatsappRoutes.js';
import paymentRoutes from './paymentRoutes.js';
import labRoutes from './labRoutes.js';
import reviewRoutes from './reviewRoutes.js';
import supportRoutes from './supportRoutes.js';
import familyRoutes from './familyRoutes.js';
import packageRoutes from './packageRoutes.js';
import settingsRoutes from './settingsRoutes.js';
import contentRoutes from './contentRoutes.js';
import contentPublicRoutes from './contentPublicRoutes.js';
import inpatientRoutes from './inpatientRoutes.js';
import departmentRoutes from './departmentRoutes.js';
import searchRoutes from './searchRoutes.js';

// Everything under /api/pg runs against PostgreSQL via Prisma. It is
// additive — mounted alongside the existing Mongo-backed /api/* routes,
// which remain the live API for the frontend until each domain is ported
// (see backend/prisma/schema.prisma header). Nothing here is reachable
// from the current UI yet.
const router = Router();

router.get('/health', (req, res) => res.json({ status: 'ok', datasource: 'postgresql' }));
router.use('/auth', authRoutes);
router.use('/organizations', orgRoutes);
router.use('/users', userRoutes);
router.use('/doctors', doctorRoutes);
router.use('/hospital', hospitalRoutes);
// Wards/beds/admissions/reception-queue — kept in their own controller and
// route file (inpatientController.js/inpatientRoutes.js) rather than
// added into hospitalController.js, but mounted at the same /hospital
// prefix since these are hospital-scoped endpoints the frontend calls
// alongside the existing ones.
router.use('/hospital', inpatientRoutes);
router.use('/admin', adminRoutes);
router.use('/patients', patientRoutes);
router.use('/appointments', appointmentRoutes);
router.use('/documents', documentRoutes);
router.use('/notifications', notificationRoutes);
router.use('/messaging', messagingRoutes);
router.use('/whatsapp', whatsappRoutes);
router.use('/payments', paymentRoutes);
router.use('/labs', labRoutes);
router.use('/support', supportRoutes);
router.use('/reviews', reviewRoutes);
// Mounted directly at the nested /hospital/departments path so this file
// (owned by a different area of work than hospitalRoutes.js) never has to
// touch hospitalRoutes.js itself.
router.use('/hospital/departments', departmentRoutes);
router.use('/family', familyRoutes);
router.use('/packages', packageRoutes);
// settingsRoutes/contentRoutes both mount their own paths under /admin
// (settings, feature-flags, content) alongside adminRoutes.js — safe since
// none of the path segments collide.
router.use('/admin', settingsRoutes);
router.use('/admin', contentRoutes);
router.use('/content', contentPublicRoutes);
// Public provider-discovery search (Home page) — see searchController.js's
// header comment for why this is a separate catalogue from doctors/
// organizations/labs above.
router.use('/search', searchRoutes);

export default router;
