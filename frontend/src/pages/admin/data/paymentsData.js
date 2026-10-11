// Static filter-picklist option lists for AdminPayments.jsx — legitimate UI
// config, not operational data. (The fabricated operational arrays that
// used to live in this file — fake transactions, refunds, payouts,
// reconciliation, and gateway-health metrics — were removed; AdminPayments
// reads all real payment data from the PostgreSQL-backed adminPg.js API.)

export const PAYMENT_STATUS_OPTIONS = [
  'All Statuses',
  'Paid',
  'Pending',
  'Authorized',
  'Failed',
  'Refunded',
  'Partially Refunded',
  'Disputed',
];

export const PAYMENT_METHOD_OPTIONS = [
  'All Methods',
  'UPI (Google Pay / PhonePe)',
  'Credit / Debit Card',
  'NetBanking',
  'TPA Cashless Insurance',
  'Cash at OPD Counter',
];

export const PAYOUT_STATUS_OPTIONS = [
  'All Payout Statuses',
  'Scheduled',
  'Processing',
  'Paid',
  'On Hold',
  'Unallocated',
];
