import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

const slotIndex = await prisma.$queryRaw`SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'appointments' AND indexname = 'appointments_active_slot_unique'`;
console.log('appointments_active_slot_unique:', JSON.stringify(slotIndex, null, 2));

const refreshTokenHash = await prisma.$queryRaw`SELECT indexname FROM pg_indexes WHERE tablename = 'refresh_tokens' AND indexdef LIKE '%UNIQUE%token_hash%'`;
console.log('refresh_tokens.token_hash unique:', JSON.stringify(refreshTokenHash, null, 2));

const paymentEventUnique = await prisma.$queryRaw`SELECT indexname FROM pg_indexes WHERE tablename = 'payment_events' AND indexdef LIKE '%UNIQUE%provider_event_id%'`;
console.log('payment_events.provider_event_id unique:', JSON.stringify(paymentEventUnique, null, 2));

const waMessageUnique = await prisma.$queryRaw`SELECT indexname FROM pg_indexes WHERE tablename = 'whatsapp_message_map' AND indexdef LIKE '%UNIQUE%'`;
console.log('whatsapp_message_map unique indexes:', JSON.stringify(waMessageUnique, null, 2));

const emailUnique = await prisma.$queryRaw`SELECT indexname FROM pg_indexes WHERE tablename = 'users' AND indexdef LIKE '%UNIQUE%email%'`;
console.log('users.email unique:', JSON.stringify(emailUnique, null, 2));

await prisma.$disconnect();
