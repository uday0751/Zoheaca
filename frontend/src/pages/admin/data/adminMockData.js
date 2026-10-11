// Static date-range filter config for AdminHeader.jsx — legitimate UI
// labels, not operational data. (Every fabricated KPI/health/chart/
// top-provider/attention/notification/search dataset that used to live in
// this file has been replaced by real PostgreSQL-backed endpoints — see
// getAdminOverview, getPlatformHealth, getAppointmentChart,
// getAdminAnalytics, and getAttentionRequired in adminPg.js.)

export const ADMIN_DATE_RANGES = [
  { id: 'today', label: 'Today', sublabel: 'Last 24 hours' },
  { id: '7days', label: 'Last 7 days', sublabel: 'vs previous 7d' },
  { id: '30days', label: 'Last 30 days', sublabel: 'vs previous month' },
];
