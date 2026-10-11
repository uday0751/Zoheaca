// Static filter-picklist option lists for AdminMessaging.jsx — legitimate
// UI config, not operational data. (Fabricated operational arrays that
// used to live here — fake templates, delivery logs, conversations,
// consent records, and integration-health metrics — were removed;
// AdminMessaging reads all real WhatsApp data from the PostgreSQL-backed
// adminPg.js API.)

export const MESSAGING_CHANNELS = ['All Channels', 'WhatsApp', 'SMS', 'Email'];

export const TEMPLATE_CATEGORIES = [
  'All Categories',
  'Appointment',
  'Verification',
  'Account',
  'Support',
  'Marketing',
  'Utility',
];

export const TEMPLATE_LANGUAGES = [
  'All Languages',
  'English (en_US)',
  'Hindi (hi_IN)',
  'Tamil (ta_IN)',
  'Telugu (te_IN)',
  'Marathi (mr_IN)',
  'Bengali (bn_IN)',
];

export const TEMPLATE_STATUSES = [
  'All Statuses',
  'Approved',
  'Pending',
  'Draft',
  'Rejected',
  'Paused',
];

export const DELIVERY_STATUSES = [
  'All Statuses',
  'Queued',
  'Sent',
  'Delivered',
  'Read',
  'Failed',
];
