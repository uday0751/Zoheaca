import { prisma } from '../../config/prisma.js';

const WEEKDAY_BY_JS_DAY = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const MAX_DAYS_AHEAD = 60;

export function parseDateOnly(dateStr) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr || '');
  if (!match) return null;
  const [, y, m, d] = match;
  const date = new Date(Number(y), Number(m) - 1, Number(d));
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

export function formatDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function formatTimeKey(date) {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

// Generates real AppointmentSlot rows for one calendar day from the
// doctor's DoctorAvailability pattern for that day of week. Never trusts
// client-supplied date/time strings — the only inputs are the doctor's own
// configured working hours and the calendar date being queried.
// Idempotent and safe under concurrency: relies on skipDuplicates against
// the UNIQUE(doctor_id, slot_start) constraint, so two overlapping calls
// for the same date just both no-op past the first insert.
export async function ensureSlotsForDate(doctorId, organizationId, date) {
  const dayOfWeek = WEEKDAY_BY_JS_DAY[date.getDay()];
  const availabilityRows = await prisma.doctorAvailability.findMany({
    where: { doctorId, organizationId, dayOfWeek, isActive: true },
  });
  if (!availabilityRows.length) return;

  const slotsToCreate = [];
  for (const avail of availabilityRows) {
    const [startH, startM] = avail.startTime.split(':').map(Number);
    const [endH, endM] = avail.endTime.split(':').map(Number);
    let cursor = new Date(date.getFullYear(), date.getMonth(), date.getDate(), startH, startM, 0, 0);
    const end = new Date(date.getFullYear(), date.getMonth(), date.getDate(), endH, endM, 0, 0);
    while (cursor < end) {
      const slotEnd = new Date(cursor.getTime() + avail.slotDurationMinutes * 60000);
      if (slotEnd > end) break;
      slotsToCreate.push({ doctorId, organizationId, slotStart: new Date(cursor), slotEnd, status: 'open' });
      cursor = slotEnd;
    }
  }
  if (slotsToCreate.length) {
    await prisma.appointmentSlot.createMany({ data: slotsToCreate, skipDuplicates: true });
  }
}

// Public entry point: validates the date, generates that day's slots on
// demand if they don't exist yet, and returns only the currently-open ones.
export async function listOpenSlots(doctorId, organizationId, dateStr) {
  const date = parseDateOnly(dateStr);
  if (!date) { const e = new Error('date must be in YYYY-MM-DD format'); e.status = 400; throw e; }

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const maxDate = new Date(today); maxDate.setDate(maxDate.getDate() + MAX_DAYS_AHEAD);
  if (date < today) { const e = new Error('date is in the past'); e.status = 400; throw e; }
  if (date > maxDate) { const e = new Error(`date is more than ${MAX_DAYS_AHEAD} days ahead`); e.status = 400; throw e; }

  await ensureSlotsForDate(doctorId, organizationId, date);

  const dayStart = new Date(date);
  const dayEnd = new Date(date); dayEnd.setDate(dayEnd.getDate() + 1);
  return prisma.appointmentSlot.findMany({
    where: { doctorId, organizationId, status: 'open', slotStart: { gte: dayStart, lt: dayEnd } },
    orderBy: { slotStart: 'asc' },
  });
}
