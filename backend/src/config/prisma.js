import { PrismaClient } from '@prisma/client';

// Singleton — not yet wired into any controller. Introduced in Phase 2 so
// later phases can import it directly once each domain is ported off Mongoose.
export const prisma = new PrismaClient();
