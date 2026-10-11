// Static filter-picklist option lists for AdminAppointments.jsx —
// legitimate UI config, not operational data. (Fabricated operational
// content that used to live here — fake dashboard metrics, and fake
// named doctors/hospitals used as dropdown options in the Create/Reassign
// modals — was removed. The doctor/facility pickers now load real
// affiliated doctors and organizations from the PostgreSQL-backed
// adminPg.js API; the create/reassign actions themselves remain an
// honest "not supported yet" gap, since no real backend endpoint exists
// for admin-initiated booking or reassignment.)

export const APPOINTMENT_STATUSES = [
  'All Statuses',
  'Pending',
  'Confirmed',
  'Checked In',
  'Completed',
  'Cancelled',
  'No Show',
  'Rescheduled',
];

export const APPOINTMENT_TYPES = [
  'All Types',
  'In-person',
  'Video',
  'Follow-up',
];

export const PAYMENT_STATUSES = [
  'All Payment Statuses',
  'Paid',
  'Pending',
  'Refunded',
  'Insurance Claim',
];

export const BOOKING_CHANNELS = [
  'All Channels',
  'Website',
  'Doctor Portal',
  'Hospital Portal',
  'Admin',
  'WhatsApp',
];
