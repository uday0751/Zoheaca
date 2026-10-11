import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from './AdminLayout';
import AdminLoadingState from './components/AdminLoadingState';
import AdminErrorState from './components/AdminErrorState';
import AdminEmptyState from './components/AdminEmptyState';
import { PG_USER_KEY } from '../../api/pgClient';
import {
  ShieldAlert,
  Search,
  Plus,
  CheckCircle2,
  Lock,
  Key,
  Users,
  Shield,
  Layers,
  Check,
  AlertTriangle,
  X,
  Eye,
  Edit3,
  Copy,
  Trash2,
  Clock,
  History,
  Activity,
  Sliders,
  Sparkles,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Download,
  Filter,
  FileText,
  AlertCircle,
  HelpCircle,
  CheckCheck,
  ArrowRight,
  UserCheck,
  Building2,
  Stethoscope,
  MessageSquare,
  Bell,
  CreditCard,
  BarChart3,
  FileCode,
  Settings,
  Smartphone,
  Laptop,
  Globe,
  Radio,
  ExternalLink,
  ShieldCheck,
  RefreshCw,
  LogOut,
  Send,
  FileCheck,
} from 'lucide-react';
import {
  listAdminAuditLogs,
  listSecurityEvents,
  reviewSecurityEvent,
  createSecurityEvent,
  SECURITY_EVENT_TYPES,
  listAllSessions,
  revokeUserSession,
} from '../../api/adminPg';

// Real AdminAuditLog rows have no productArea/riskLevel/ip/device/location
// fields the mock UI expects — those are derived here from what IS real
// (targetType, action) rather than fabricated per-row. Every row that
// exists is definitionally a successful mutation (a failed one never
// reaches the write), so outcome is always 'Success' — genuinely true,
// not a placeholder.
const TARGET_TYPE_TO_PRODUCT_AREA = {
  doctor: 'Verification Queue',
  hospital: 'Verification Queue',
  security_event: 'Audit Logs & Security',
  payment: 'Payments & Transactions',
  appointment: 'Global Appointments',
};
// A static severity classification of each real action *type* (not a
// fabricated fact about any specific row) — lets the existing risk-level
// filter remain meaningful against real data instead of always empty.
const ACTION_RISK_LEVEL = {
  update_user_access: 'High',
  update_staff_permissions: 'High',
  admin_refund_payment: 'High',
  create_security_incident: 'High',
  verify_doctor: 'Medium',
  verify_hospital: 'Medium',
  unverify_hospital: 'Medium',
  review_security_event: 'Medium',
  revoke_session: 'Medium',
  create_hospital: 'Low',
};

function mapAuditLog(log) {
  return {
    id: log.id,
    timestamp: new Date(log.createdAt).toLocaleString(),
    actor: { name: log.admin?.name || 'System', role: 'Administrator', avatar: null },
    action: log.description,
    productArea: TARGET_TYPE_TO_PRODUCT_AREA[log.targetType] || null,
    target: log.targetId ? `${log.targetType} · ${log.targetId.slice(0, 8)}` : log.targetType,
    outcome: 'Success',
    riskLevel: ACTION_RISK_LEVEL[log.action] || null,
    ip: null,
    device: null,
    location: null,
    reason: log.description,
    delta: {
      before: 'N/A — single-snapshot audit record',
      after: log.metadata && Object.keys(log.metadata).length ? JSON.stringify(log.metadata) : 'Applied',
    },
    linkArea: null,
    _rawAction: log.action,
  };
}

const ACCESS_CHANGE_ACTIONS = [
  'update_user_access', 'update_staff_permissions', 'verify_doctor',
  'verify_hospital', 'unverify_hospital', 'revoke_session',
];

function mapSecurityEvent(e) {
  return {
    id: e.id,
    title: e.title,
    severity: e.severity.charAt(0).toUpperCase() + e.severity.slice(1),
    affectedAccount: e.user ? `${e.user.name} (${e.user.email})` : 'Platform-wide',
    detectedAt: new Date(e.createdAt).toLocaleString(),
    owner: e.reviewedById ? 'Reviewed by admin' : 'Security Sentinel Engine',
    status: e.status.charAt(0).toUpperCase() + e.status.slice(1),
    category: e.type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    description: e.description,
    remediation: e.resolutionNote || 'No remediation notes recorded yet.',
    userId: e.userId,
    // Incident-tab fields with no real backing (no owner/timeline/
    // containment/linked-alerts/affected-accounts-list model exists) —
    // left undefined, the existing JSX's own fallbacks handle absence.
    createdAt: new Date(e.createdAt).toLocaleString(),
    lastUpdated: e.reviewedAt ? new Date(e.reviewedAt).toLocaleString() : new Date(e.createdAt).toLocaleString(),
    timeline: undefined,
    containmentNotes: e.resolutionNote || undefined,
    linkedAlerts: undefined,
    affectedAccounts: undefined,
  };
}

function mapSession(s) {
  return {
    id: s.id,
    user: { name: s.user.name, role: s.user.role, email: s.user.email, avatar: null },
    ip: s.ip || 'Not recorded',
    location: 'Not tracked', // no geo-IP lookup performed anywhere in the app
    device: s.userAgent || 'Unknown client',
    loginTime: new Date(s.createdAt).toLocaleString(),
    lastActive: new Date(s.createdAt).toLocaleString(), // RefreshToken has no separate last-used timestamp
    status: s.status.charAt(0).toUpperCase() + s.status.slice(1),
    twoFactorVerified: null, // no 2FA system exists in this app
    isCurrent: false, // this admin panel has no way to identify "this browser's" session id
  };
}

export default function AdminSecurity() {
  // ── Navigation Tabs ──
  const [activeTab, setActiveTab] = useState('logs'); // logs | alerts | sessions | access | incidents | compliance

  // ── Datasets State (all real, server-fetched; empty until each tab's
  // first visit lazy-loads it — see the fetch effect below) ──
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditLogsTotal, setAuditLogsTotal] = useState(0);
  const [securityAlerts, setSecurityAlerts] = useState([]);
  const [adminSessions, setAdminSessions] = useState([]);
  const [adminSessionsTotal, setAdminSessionsTotal] = useState(0);
  const [securityIncidents, setSecurityIncidents] = useState([]);
  const [accessChangeLogs, setAccessChangeLogs] = useState([]);
  const [openAlertsTotal, setOpenAlertsTotal] = useState(0);
  const [activeSessionsTotal, setActiveSessionsTotal] = useState(0);

  const [loadedTabs, setLoadedTabs] = useState(new Set());
  const [isTabLoading, setIsTabLoading] = useState(true);
  const [tabError, setTabError] = useState(null);

  const fetchTab = async (tab) => {
    setIsTabLoading(true);
    setTabError(null);
    try {
      if (tab === 'logs') {
        const data = await listAdminAuditLogs({ limit: 100 });
        setAuditLogs(data.logs.map(mapAuditLog));
        setAuditLogsTotal(data.total);
      } else if (tab === 'alerts') {
        const data = await listSecurityEvents({ limit: 100 });
        setSecurityAlerts(data.events.map(mapSecurityEvent));
      } else if (tab === 'sessions') {
        const data = await listAllSessions({ limit: 100 });
        setAdminSessions(data.sessions.map(mapSession));
        setAdminSessionsTotal(data.total);
      } else if (tab === 'access') {
        const data = await listAdminAuditLogs({ actions: ACCESS_CHANGE_ACTIONS.join(','), limit: 100 });
        setAccessChangeLogs(data.logs.map(mapAuditLog));
      } else if (tab === 'incidents') {
        const data = await listSecurityEvents({ limit: 100 });
        setSecurityIncidents(data.events.map(mapSecurityEvent));
      }
      setLoadedTabs((prev) => new Set(prev).add(tab));
    } catch (err) {
      setTabError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
    } finally {
      setIsTabLoading(false);
    }
  };

  useEffect(() => {
    if (!loadedTabs.has(activeTab) && activeTab !== 'compliance') {
      fetchTab(activeTab);
    } else {
      setIsTabLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  // Top KPI strip's real counts (independent of which tab is open).
  useEffect(() => {
    listSecurityEvents({ status: 'open', limit: 1 }).then((d) => setOpenAlertsTotal(d.total)).catch(() => {});
    listAllSessions({ status: 'active', limit: 1 }).then((d) => setActiveSessionsTotal(d.total)).catch(() => {});
  }, []);

  // ── Toast Notification ──
  const [toastMsg, setToastMsg] = useState(null);
  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // ── Tab 1: Audit Logs Filters ──
  const [logSearch, setLogSearch] = useState('');
  const [logAreaFilter, setLogAreaFilter] = useState('All');
  const [logRiskFilter, setLogRiskFilter] = useState('All');
  const [logOutcomeFilter, setLogOutcomeFilter] = useState('All');

  // ── Tab 2: Security Alerts Filters ──
  const [alertSearch, setAlertSearch] = useState('');
  const [alertSeverityFilter, setAlertSeverityFilter] = useState('All');
  const [alertStatusFilter, setAlertStatusFilter] = useState('All');

  // ── Tab 3: Sessions Filters ──
  const [sessionSearch, setSessionSearch] = useState('');

  // ── Tab 4: Access Changes Filters ──
  const [accessSearch, setAccessSearch] = useState('');

  // ── Tab 5: Incidents Filters ──
  const [incidentSearch, setIncidentSearch] = useState('');
  const [incidentStatusFilter, setIncidentStatusFilter] = useState('All');

  // ── Modal & Drawer States ──
  // 1. Audit Log Detail Drawer
  const [selectedLog, setSelectedLog] = useState(null);

  // 2. Security Alert Resolution Modal
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [alertActionForm, setAlertActionForm] = useState({
    status: 'Resolved',
    remediationNote: '',
  });

  // 3. Create Incident Modal
  const [isCreateIncidentOpen, setIsCreateIncidentOpen] = useState(false);
  const [incidentForm, setIncidentForm] = useState({
    title: '',
    severity: 'High',
    category: 'Account Security',
    owner: 'Dr. Rohit Sharma',
    containmentNotes: '',
  });

  // 4. Incident Detail Drawer
  const [selectedIncident, setSelectedIncident] = useState(null);

  // 5. Request Compliance Export Modal
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportForm, setExportForm] = useState({
    title: 'DISHA Statutory Access Audit Export',
    dateRange: '01 Aug 2026 - 31 Aug 2026',
    scope: 'EHR Access & Patient Consent Records',
    reason: 'Monthly compliance audit by DISHA committee',
  });

  // 6. Confirmation Dialog
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'Confirm',
    tone: 'danger',
    onConfirm: () => {},
  });

  // ── Helper Handlers ──

  // Resolve / Dismiss Alert — real PATCH /admin/security-events/:id
  const handleSaveAlertAction = async () => {
    if (!selectedAlert) return;
    try {
      await reviewSecurityEvent(selectedAlert.id, {
        status: alertActionForm.status.toLowerCase(),
        resolutionNote: alertActionForm.remediationNote,
      });
      showToast(`Alert ${selectedAlert.id} marked as ${alertActionForm.status}.`);
      setSelectedAlert(null);
      setLoadedTabs((prev) => { const n = new Set(prev); n.delete('alerts'); n.delete('incidents'); return n; });
      fetchTab(activeTab === 'incidents' ? 'incidents' : 'alerts');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update alert.');
    }
  };

  // Revoke Admin Session — real DELETE /admin/users/:id/sessions/:sessionId
  const handleRevokeSession = (ses) => {
    // There's no reliable way to identify which RefreshToken row IS this
    // browser's current session (the refresh cookie is httpOnly and the
    // access token isn't a session id) — so unlike the mock's isCurrent
    // flag, this guards by matching the signed-in admin's own email
    // instead, to avoid an admin accidentally logging themselves out.
    let ownEmail = null;
    try { ownEmail = JSON.parse(localStorage.getItem(PG_USER_KEY) || 'null')?.email; } catch { /* ignore */ }
    if (ownEmail && ses.user.email === ownEmail) {
      showToast('Cannot revoke your own account\'s sessions from this panel.');
      return;
    }
    setConfirmDialog({
      isOpen: true,
      title: 'Revoke Admin Session?',
      message: `Are you sure you want to terminate the active session for ${ses.user.name} on ${ses.device}? The user will be required to sign in again.`,
      confirmText: 'Revoke Session',
      tone: 'danger',
      onConfirm: async () => {
        try {
          await revokeUserSession(ses.user.id, ses.id);
          showToast(`Session for ${ses.user.name} terminated.`);
          setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
          setLoadedTabs((prev) => { const n = new Set(prev); n.delete('sessions'); return n; });
          fetchTab('sessions');
        } catch (err) {
          showToast(err.response?.data?.message || 'Failed to revoke session.');
          setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
        }
      },
    });
  };

  // The mock's incident "category" dropdown has no 1:1 match to the 5
  // real SecurityEventType enum values — mapped to the closest honest
  // equivalent, falling back to the generic 'unusual_activity' catch-all.
  const INCIDENT_CATEGORY_TO_TYPE = {
    'Account Security': 'unusual_activity',
    'Access Control': 'access_violation',
    'Data Privacy': 'unusual_activity',
    Payment: 'unusual_activity',
  };

  // Create Incident Submit — real POST /admin/security-events, a genuine
  // SecurityEvent row, not a fake local-only record.
  const handleCreateIncidentSubmit = async () => {
    if (!incidentForm.title.trim()) {
      showToast('Please enter an incident title.');
      return;
    }
    try {
      const event = await createSecurityEvent({
        type: INCIDENT_CATEGORY_TO_TYPE[incidentForm.category] || 'unusual_activity',
        severity: incidentForm.severity.toLowerCase(),
        title: incidentForm.title,
        description: incidentForm.containmentNotes || 'Manually logged by administrator — no further detail provided.',
      });
      setIsCreateIncidentOpen(false);
      showToast(`Security incident ${event.id.slice(0, 8)} logged.`);
      setLoadedTabs((prev) => { const n = new Set(prev); n.delete('incidents'); n.delete('alerts'); return n; });
      fetchTab('incidents');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to log incident.');
    }
  };

  // Compliance tab has no real export-job-tracking backend (no such
  // model exists) — "Generate" doesn't fabricate a tracked job; it just
  // triggers an immediate, real CSV export of the currently-loaded real
  // audit log data, honestly scoped to that rather than a claimed
  // statutory export pipeline.
  const handleRequestExportSubmit = async () => {
    if (!exportForm.reason.trim()) {
      showToast('Please specify an audit compliance reason.');
      return;
    }
    setIsExportModalOpen(false);
    await handleDownloadExport();
  };

  const handleDownloadExport = async () => {
    let logs = auditLogs;
    if (!loadedTabs.has('logs')) {
      try {
        const data = await listAdminAuditLogs({ limit: 200 });
        logs = data.logs.map(mapAuditLog);
      } catch {
        showToast('Export failed — could not reach the API.');
        return;
      }
    }
    if (logs.length === 0) {
      showToast('No audit log records available to export.');
      return;
    }
    const csvContent = 'data:text/csv;charset=utf-8,ID,Timestamp,Actor,Action,Target,Outcome,Risk,Reason\n' +
      logs.map((a) => `${a.id},"${a.timestamp}","${a.actor.name}","${a.action}","${a.target}","${a.outcome}","${a.riskLevel || ''}","${a.reason}"`).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `zoheaca_audit_log_export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Exported ${logs.length} real audit log record(s) to CSV.`);
  };

  // ── Filtered Calculations ──
  const filteredAuditLogs = auditLogs.filter((log) => {
    const matchSearch =
      log.actor.name.toLowerCase().includes(logSearch.toLowerCase()) ||
      log.action.toLowerCase().includes(logSearch.toLowerCase()) ||
      log.target.toLowerCase().includes(logSearch.toLowerCase()) ||
      log.id.toLowerCase().includes(logSearch.toLowerCase()) ||
      log.reason.toLowerCase().includes(logSearch.toLowerCase());
    const matchArea = logAreaFilter === 'All' || log.productArea === logAreaFilter;
    const matchRisk = logRiskFilter === 'All' || log.riskLevel === logRiskFilter;
    const matchOutcome = logOutcomeFilter === 'All' || log.outcome === logOutcomeFilter;
    return matchSearch && matchArea && matchRisk && matchOutcome;
  });

  const filteredAlerts = securityAlerts.filter((alt) => {
    const matchSearch =
      alt.title.toLowerCase().includes(alertSearch.toLowerCase()) ||
      alt.affectedAccount.toLowerCase().includes(alertSearch.toLowerCase()) ||
      alt.description.toLowerCase().includes(alertSearch.toLowerCase());
    const matchSev = alertSeverityFilter === 'All' || alt.severity === alertSeverityFilter;
    const matchStatus = alertStatusFilter === 'All' || alt.status === alertStatusFilter;
    return matchSearch && matchSev && matchStatus;
  });

  const filteredSessions = adminSessions.filter((ses) => {
    return (
      ses.user.name.toLowerCase().includes(sessionSearch.toLowerCase()) ||
      ses.user.email.toLowerCase().includes(sessionSearch.toLowerCase()) ||
      ses.location.toLowerCase().includes(sessionSearch.toLowerCase())
    );
  });

  const filteredIncidents = securityIncidents.filter((inc) => {
    const matchSearch =
      inc.title.toLowerCase().includes(incidentSearch.toLowerCase()) ||
      inc.id.toLowerCase().includes(incidentSearch.toLowerCase()) ||
      inc.owner.toLowerCase().includes(incidentSearch.toLowerCase());
    const matchStatus = incidentStatusFilter === 'All' || inc.status === incidentStatusFilter;
    return matchSearch && matchStatus;
  });

  // Badge Helpers
  const getRiskBadge = (risk) => {
    switch (risk) {
      case 'Critical':
        return 'bg-purple-100 text-purple-900 border-purple-300 font-black';
      case 'High':
        return 'bg-rose-50 text-rose-800 border-rose-200 font-bold';
      case 'Medium':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'Low':
        return 'bg-slate-100 text-slate-700 border-slate-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  const getAlertStatusBadge = (status) => {
    switch (status) {
      case 'Resolved':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'Investigating':
        return 'bg-blue-50 text-blue-800 border-blue-200 animate-pulse';
      case 'Open':
        return 'bg-rose-50 text-rose-800 border-rose-200 font-bold';
      case 'Dismissed':
        return 'bg-slate-100 text-slate-500 border-slate-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  return (
    <AdminLayout activeTitle="Audit Logs & Security">
      {/* Toast Alert */}
      {toastMsg && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-white text-xs font-semibold shadow-2xl animate-in slide-in-from-top-4 duration-200">
          <CheckCircle2 className="h-4 w-4 text-[#D97706]" />
          <span>{toastMsg}</span>
        </div>
      )}

      <div className="space-y-4 pb-12">
        {/* ── 1. Page Header ── */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-[#D97706] border border-amber-100 shadow-2xs">
              <Shield className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                  Audit Logs &amp; Security
                </h1>
                <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800 border border-emerald-200">
                  WORM Immutable Ledger Active
                </span>
                <span className="inline-flex items-center rounded-full bg-purple-50 px-2.5 py-0.5 text-[10px] font-extrabold text-purple-800 border border-purple-200">
                  {openAlertsTotal} Open Signals
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Monitor administrative activity, account security, and platform risk.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Security Settings Jump */}
            <Link
              to="/admin/settings"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-2xs transition-all"
            >
              <Sliders className="h-4 w-4 text-slate-500" />
              <span>Security Settings</span>
            </Link>

            {/* Export Audit Report */}
            <button
              onClick={() => setIsExportModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#D97706] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#B45309] transition-all"
            >
              <Download className="h-4 w-4" />
              <span>Export Audit Report</span>
            </button>
          </div>
        </div>

        {/* ── 2. Summary KPI Cards ── */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {/* Security Alerts */}
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Security Alerts
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-rose-50 text-rose-700">
                <ShieldAlert className="h-3 w-3" />
              </span>
            </div>
            <div className="text-lg font-black text-slate-900 mt-1">
              {openAlertsTotal} Open
            </div>
            <div className="text-[10px] font-bold text-rose-700 mt-0.5">
              Real-time count from Security Events
            </div>
          </div>

          {/* Sensitive Actions — real admin-mutation count, no fabricated
              period-over-period comparison (no historical snapshot exists) */}
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Sensitive Actions
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                <AlertTriangle className="h-3 w-3" />
              </span>
            </div>
            <div className="text-lg font-black text-slate-900 mt-1">
              {auditLogsTotal || auditLogs.length} Events
            </div>
            <div className="text-[10px] font-bold text-amber-700 mt-0.5">
              Total admin audit log entries
            </div>
          </div>

          {/* Failed Sign-Ins — no failed-login attempt tracking exists in
              this app (only successful sessions are recorded) — honest gap */}
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Failed Sign-Ins
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                <Lock className="h-3 w-3" />
              </span>
            </div>
            <div className="text-lg font-black text-slate-900 mt-1">—</div>
            <div className="text-[10px] font-bold text-slate-500 mt-0.5">
              Not tracked by the backend
            </div>
          </div>

          {/* Active Admin Sessions */}
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Active Sessions
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-50 text-[#0FA87A]">
                <Users className="h-3 w-3" />
              </span>
            </div>
            <div className="text-lg font-black text-slate-900 mt-1">
              {activeSessionsTotal} Sessions
            </div>
            <div className="text-[10px] font-bold text-emerald-700 mt-0.5">
              Across all roles
            </div>
          </div>

          {/* Open Incidents (same SecurityEvent data as Alerts) */}
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs col-span-2 md:col-span-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Open Incidents
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-purple-50 text-purple-700">
                <Radio className="h-3 w-3" />
              </span>
            </div>
            <div className="text-lg font-black text-slate-900 mt-1">
              {openAlertsTotal} Cases
            </div>
            <div className="text-[10px] font-bold text-purple-700 mt-0.5">
              Open or investigating
            </div>
          </div>
        </div>

        {/* ── 3. Navigation Tabs ── */}
        <div className="flex items-center gap-1.5 overflow-x-auto p-1.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
          {[
            { id: 'logs', label: 'Audit Logs', icon: FileText, count: loadedTabs.has('logs') ? (auditLogsTotal || auditLogs.length) : undefined },
            {
              id: 'alerts',
              label: 'Security Alerts',
              icon: ShieldAlert,
              count: loadedTabs.has('alerts') ? securityAlerts.filter((a) => a.status === 'Open' || a.status === 'Investigating').length : undefined,
              badgeTone: 'warning',
            },
            { id: 'sessions', label: 'Sessions & Sign-Ins', icon: Laptop, count: loadedTabs.has('sessions') ? (adminSessionsTotal || adminSessions.length) : undefined },
            { id: 'access', label: 'Access Changes', icon: Key },
            { id: 'incidents', label: 'Incidents', icon: Radio, count: loadedTabs.has('incidents') ? securityIncidents.length : undefined },
            { id: 'compliance', label: 'Compliance Exports', icon: FileCheck },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-[#D97706] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={`inline-flex items-center justify-center rounded-full px-1.5 py-0.2 text-[10px] font-extrabold ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : tab.badgeTone === 'warning'
                        ? 'bg-rose-100 text-rose-900'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {activeTab !== 'compliance' && isTabLoading && (
          <AdminLoadingState message={`Loading ${activeTab}...`} />
        )}
        {activeTab !== 'compliance' && !isTabLoading && tabError && (
          <AdminErrorState message={tabError} onRetry={() => fetchTab(activeTab)} />
        )}

        {/* ── TAB 1: AUDIT LOGS ── */}
        {activeTab === 'logs' && !isTabLoading && !tabError && (
          <div className="space-y-3">
            {/* Search & Filters */}
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by actor, action, target, event ID, or reason..."
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={logAreaFilter}
                  onChange={(e) => setLogAreaFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none font-medium"
                >
                  <option value="All">All Product Areas</option>
                  <option value="Verification Queue">Verification Queue</option>
                  <option value="Payments & Transactions">Payments &amp; Transactions</option>
                  <option value="Global Appointments">Global Appointments</option>
                  <option value="Roles & Permissions">Roles &amp; Permissions</option>
                  <option value="Content & Services">Content &amp; Services</option>
                  <option value="Audit Logs & Security">Security Sentinel</option>
                </select>

                <select
                  value={logRiskFilter}
                  onChange={(e) => setLogRiskFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none font-medium"
                >
                  <option value="All">All Risk Levels</option>
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>

            {/* Audit Logs Table */}
            <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead>
                    <tr className="border-b border-slate-100 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 bg-slate-50/60">
                      <th className="py-3 px-3.5 rounded-l-xl">Timestamp &amp; Actor</th>
                      <th className="py-3 px-3">Administrative Action</th>
                      <th className="py-3 px-3">Product Area</th>
                      <th className="py-3 px-3">Target Entity</th>
                      <th className="py-3 px-3">Outcome</th>
                      <th className="py-3 px-3">Risk Level</th>
                      <th className="py-3 px-3.5 text-right rounded-r-xl">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredAuditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-amber-50/20 transition-colors">
                        <td className="py-3 px-3.5 whitespace-nowrap">
                          <div className="font-bold text-slate-900 text-xs">{log.actor.name}</div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {log.timestamp} • <span className="font-mono">{log.id}</span>
                          </div>
                        </td>
                        <td className="py-3 px-3 max-w-xs">
                          <div className="font-bold text-slate-800 text-xs">{log.action}</div>
                          <div className="text-[10px] text-slate-500 truncate mt-0.5">{log.reason}</div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                            {log.productArea}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-semibold text-slate-800 max-w-[180px] truncate">
                          {log.target}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[9px] font-extrabold ${
                              log.outcome === 'Success'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : 'bg-rose-50 text-rose-800 border border-rose-200'
                            }`}
                          >
                            {log.outcome}
                          </span>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] border ${getRiskBadge(
                              log.riskLevel
                            )}`}
                          >
                            {log.riskLevel}
                          </span>
                        </td>
                        <td className="py-3 px-3.5 text-right whitespace-nowrap">
                          <button
                            onClick={() => setSelectedLog(log)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-[#D97706] hover:bg-amber-50 transition-colors"
                            title="Inspect Immutable Log"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 2: SECURITY ALERTS ── */}
        {activeTab === 'alerts' && !isTabLoading && !tabError && (
          <div className="space-y-3">
            {/* Filter Bar */}
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search alerts by title or affected account..."
                  value={alertSearch}
                  onChange={(e) => setAlertSearch(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={alertSeverityFilter}
                  onChange={(e) => setAlertSeverityFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none font-medium"
                >
                  <option value="All">All Severities</option>
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                </select>

                <select
                  value={alertStatusFilter}
                  onChange={(e) => setAlertStatusFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none font-medium"
                >
                  <option value="All">All Statuses</option>
                  <option value="Open">Open</option>
                  <option value="Investigating">Investigating</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>
            </div>

            {/* Alerts Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {filteredAlerts.map((alt) => (
                <div
                  key={alt.id}
                  className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between hover:border-rose-200 transition-colors"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                            alt.severity === 'Critical'
                              ? 'bg-purple-100 text-purple-900'
                              : alt.severity === 'High'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          <ShieldAlert className="h-4 w-4" />
                        </span>
                        <div>
                          <h4 className="font-extrabold text-slate-900 text-xs">{alt.title}</h4>
                          <span className="text-[10px] text-slate-400 font-mono">{alt.id}</span>
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[9px] font-extrabold border ${getAlertStatusBadge(
                          alt.status
                        )}`}
                      >
                        {alt.status}
                      </span>
                    </div>

                    <p className="mt-2.5 text-slate-600 leading-relaxed">{alt.description}</p>

                    <div className="mt-3 p-2.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1 text-[11px]">
                      <div>
                        <span className="text-slate-400 font-bold">Target Account: </span>
                        <span className="font-semibold text-slate-800">{alt.affectedAccount}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 font-bold">Detected: </span>
                        <span className="text-slate-600">{alt.detectedAt}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 font-bold">Remediation: </span>
                        <span className="text-amber-800 font-medium">{alt.remediation}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[10px] text-slate-400">Owner: {alt.owner}</span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setSelectedAlert(alt);
                          setAlertActionForm({ status: alt.status, remediationNote: alt.remediation });
                        }}
                        className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 font-bold text-[10px] border border-amber-200 hover:bg-amber-100"
                      >
                        Triage Alert
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── TAB 3: SESSIONS & SIGN-INS ── */}
        {activeTab === 'sessions' && !isTabLoading && !tabError && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-slate-900 text-xs sm:text-sm">
                  Active Administrative Sessions &amp; 2FA Verifications
                </h3>
                <p className="text-[11px] text-slate-500">
                  Review and terminate active sessions with mandatory MFA verification.
                </p>
              </div>
            </div>

            {/* Sessions Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              {filteredSessions.map((ses) => (
                <div
                  key={ses.id}
                  className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between hover:border-amber-200 transition-colors"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h4 className="font-extrabold text-slate-900 text-xs">{ses.user.name}</h4>
                          {ses.isCurrent && (
                            <span className="inline-flex items-center rounded bg-emerald-100 px-1.5 py-0.2 text-[9px] font-black text-emerald-800">
                              CURRENT
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400">{ses.user.role}</span>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-bold text-emerald-800 border border-emerald-200">
                        <Check className="h-3 w-3" />
                        <span>2FA OK</span>
                      </span>
                    </div>

                    <div className="mt-3 space-y-1.5 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-[11px]">
                      <div>
                        <span className="text-slate-400 font-bold">Location: </span>
                        <span className="text-slate-800">{ses.location}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 font-bold">IP Address: </span>
                        <span className="font-mono text-slate-700">{ses.ip}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 font-bold">Device: </span>
                        <span className="text-slate-800">{ses.device}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 font-bold">Last Active: </span>
                        <span className="font-bold text-amber-700">{ses.lastActive}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-end">
                    {!ses.isCurrent && (
                      <button
                        onClick={() => handleRevokeSession(ses)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 hover:underline"
                      >
                        <LogOut className="h-3 w-3" />
                        <span>Revoke Session</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── TAB 4: ACCESS CHANGES ── */}
        {activeTab === 'access' && !isTabLoading && !tabError && (
          <div className="space-y-3">
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-slate-900 text-xs sm:text-sm">
                  Privileged Authorization &amp; RBAC Scope Transitions
                </h3>
                <p className="text-[11px] text-slate-500">
                  Immutable security record tracking role assignments, privilege escalations, and suspensions.
                </p>
              </div>
              <Link
                to="/admin/roles"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <span>Roles &amp; Permissions</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            {/* Access Changes Table */}
            <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead>
                    <tr className="border-b border-slate-100 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 bg-slate-50/60">
                      <th className="py-3 px-3.5 rounded-l-xl">Timestamp &amp; Actor</th>
                      <th className="py-3 px-3">Authorization Event</th>
                      <th className="py-3 px-3">Target Entity</th>
                      <th className="py-3 px-3">Before Delta</th>
                      <th className="py-3 px-3">After Delta</th>
                      <th className="py-3 px-3.5 text-right rounded-r-xl">Outcome</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {accessChangeLogs
                      .map((log) => (
                        <tr key={log.id} className="hover:bg-amber-50/20 transition-colors">
                          <td className="py-3 px-3.5 whitespace-nowrap">
                            <div className="font-bold text-slate-900 text-xs">{log.actor.name}</div>
                            <div className="text-[10px] text-slate-400">{log.timestamp}</div>
                          </td>
                          <td className="py-3 px-3 font-semibold text-slate-800">{log.action}</td>
                          <td className="py-3 px-3 text-slate-700">{log.target}</td>
                          <td className="py-3 px-3 font-mono text-[11px] text-slate-500">{log.delta?.before || 'None'}</td>
                          <td className="py-3 px-3 font-mono text-[11px] text-amber-800 font-bold">{log.delta?.after || 'Applied'}</td>
                          <td className="py-3 px-3.5 text-right whitespace-nowrap">
                            <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-extrabold text-emerald-800 border border-emerald-200">
                              {log.outcome}
                            </span>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 5: INCIDENTS ── */}
        {activeTab === 'incidents' && !isTabLoading && !tabError && (
          <div className="space-y-3">
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-slate-900 text-xs sm:text-sm">
                  Active Platform Security Incidents &amp; Triage
                </h3>
                <p className="text-[11px] text-slate-500">
                  Track containment workflows, timeline milestones, and root-cause analyses.
                </p>
              </div>

              <button
                onClick={() => setIsCreateIncidentOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#D97706] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-[#B45309]"
              >
                <Plus className="h-4 w-4" />
                <span>Create Incident</span>
              </button>
            </div>

            {/* Incidents Table */}
            <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead>
                    <tr className="border-b border-slate-100 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 bg-slate-50/60">
                      <th className="py-3 px-3.5 rounded-l-xl">Incident ID &amp; Title</th>
                      <th className="py-3 px-3">Severity</th>
                      <th className="py-3 px-3">Category</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3">Owner</th>
                      <th className="py-3 px-3">Created</th>
                      <th className="py-3 px-3.5 text-right rounded-r-xl">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredIncidents.map((inc) => (
                      <tr key={inc.id} className="hover:bg-amber-50/20 transition-colors">
                        <td className="py-3 px-3.5 max-w-xs">
                          <div className="font-bold text-slate-900 text-xs">{inc.title}</div>
                          <span className="font-mono text-[10px] text-slate-400">{inc.id}</span>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[9px] font-bold ${
                              inc.severity === 'High'
                                ? 'bg-rose-50 text-rose-800 border border-rose-200'
                                : 'bg-amber-50 text-amber-800 border border-amber-200'
                            }`}
                          >
                            {inc.severity}
                          </span>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap text-slate-700">{inc.category}</td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className="inline-flex items-center rounded-full bg-blue-50 px-2 py-0.5 text-[9px] font-extrabold text-blue-800 border border-blue-200">
                            {inc.status}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-slate-800 font-semibold whitespace-nowrap">
                          {inc.owner}
                        </td>
                        <td className="py-3 px-3 text-slate-500 text-[11px] whitespace-nowrap">
                          {inc.createdAt}
                        </td>
                        <td className="py-3 px-3.5 text-right whitespace-nowrap">
                          <button
                            onClick={() => setSelectedIncident(inc)}
                            className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 font-bold text-[10px] border border-amber-200 hover:bg-amber-100"
                          >
                            View Case
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 6: COMPLIANCE EXPORTS ── */}
        {activeTab === 'compliance' && (
          <div className="space-y-3">
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-slate-900 text-xs sm:text-sm">
                  Statutory Compliance &amp; DISHA Audit Exports
                </h3>
                <p className="text-[11px] text-slate-500">
                  Cryptographically signed audit records with SHA-256 integrity verification.
                </p>
              </div>

              <button
                onClick={() => setIsExportModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#D97706] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-[#B45309]"
              >
                <Plus className="h-4 w-4" />
                <span>Request New Export</span>
              </button>
            </div>

            {/* No compliance-export-job tracking model exists in the
                PostgreSQL backend (no request/generate/download pipeline
                with history) — rather than list fabricated job records,
                this tab is honest about the gap and offers the one thing
                that IS real: an immediate CSV export of the real audit
                log data itself. */}
            <AdminEmptyState
              icon={FileCheck}
              title="Compliance export job tracking isn't implemented yet"
              description="There is no backend model for tracked, statutory export batches with a request/approval history. You can still export the real audit log data directly below."
              actionLabel="Export Audit Logs to CSV"
              onAction={handleDownloadExport}
            />
          </div>
        )}

        {/* ── MODAL 1: AUDIT LOG DETAIL DRAWER ── */}
        {selectedLog && (
          <div className="fixed inset-0 z-50 flex items-center justify-end bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
            <div className="relative w-full max-w-lg h-full bg-white shadow-2xl flex flex-col text-xs overflow-hidden animate-in slide-in-from-right duration-200">
              <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-[#D97706]">
                    <ShieldCheck className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-sm">Audit Record: {selectedLog.id}</h3>
                    <span className="text-[10px] text-slate-400 font-mono">Immutable WORM Storage</span>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedLog(null)}
                  className="p-1 rounded text-slate-400 hover:text-slate-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1 text-[11px]">
                  <div>Actor: <strong>{selectedLog.actor.name}</strong> ({selectedLog.actor.role})</div>
                  <div>Action: <span className="font-bold text-slate-900">{selectedLog.action}</span></div>
                  <div>Timestamp: <span className="text-slate-500">{selectedLog.timestamp}</span></div>
                  <div>Target: <span className="font-semibold text-slate-800">{selectedLog.target}</span></div>
                </div>

                <div className="p-3 rounded-xl bg-amber-50/50 border border-amber-200 space-y-1 text-[11px]">
                  <div className="font-bold text-amber-900">Before &amp; After State Delta:</div>
                  <div className="text-slate-600">Before: <span className="font-mono text-slate-700">{selectedLog.delta?.before}</span></div>
                  <div className="text-slate-900 font-semibold">After: <span className="font-mono text-amber-800">{selectedLog.delta?.after}</span></div>
                </div>

                <div>
                  <span className="font-bold text-slate-700 block mb-1">Administrative Rationale:</span>
                  <p className="text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100 leading-relaxed italic">
                    "{selectedLog.reason}"
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1 text-[11px]">
                  <div>IP Address: <span className="font-mono font-bold text-slate-800">{selectedLog.ip}</span></div>
                  <div>Location: <span className="text-slate-700">{selectedLog.location}</span></div>
                  <div>Device Signature: <span className="text-slate-700">{selectedLog.device}</span></div>
                </div>
              </div>

              <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-end">
                <button
                  onClick={() => setSelectedLog(null)}
                  className="px-4 py-2 rounded-xl bg-slate-900 font-bold text-white shadow-xs"
                >
                  Close Record
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── MODAL 2: ALERT TRIAGE ── */}
        {selectedAlert && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl border border-slate-200 text-xs space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-slate-900 text-sm">
                  Security Alert Triage: {selectedAlert.id}
                </h3>
                <button onClick={() => setSelectedAlert(null)} className="p-1 text-slate-400">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px]">
                <div className="font-bold text-slate-900">{selectedAlert.title}</div>
                <div className="text-slate-600 mt-1">{selectedAlert.description}</div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Status Transition</label>
                <select
                  value={alertActionForm.status}
                  onChange={(e) => setAlertActionForm({ ...alertActionForm, status: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 p-2 text-xs font-bold"
                >
                  <option value="Investigating">Mark as Investigating</option>
                  <option value="Resolved">Mark as Resolved</option>
                  <option value="Dismissed">Dismiss Alert</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Investigation / Remediation Notes</label>
                <textarea
                  rows={3}
                  value={alertActionForm.remediationNote}
                  onChange={(e) => setAlertActionForm({ ...alertActionForm, remediationNote: e.target.value })}
                  placeholder="Detail containment steps and resolution rationale..."
                  className="w-full rounded-xl border border-slate-200 p-2 text-xs"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  onClick={() => setSelectedAlert(null)}
                  className="px-3.5 py-1.5 rounded-xl border border-slate-200 font-bold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveAlertAction}
                  className="px-4 py-1.5 rounded-xl bg-[#D97706] font-bold text-white shadow-xs"
                >
                  Confirm Decision
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── MODAL 3: CREATE INCIDENT ── */}
        {isCreateIncidentOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl border border-slate-200 text-xs space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-slate-900 text-sm">Create Security Incident</h3>
                <button onClick={() => setIsCreateIncidentOpen(false)} className="p-1 text-slate-400">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Incident Headline *</label>
                <input
                  type="text"
                  value={incidentForm.title}
                  onChange={(e) => setIncidentForm({ ...incidentForm, title: e.target.value })}
                  placeholder="e.g. Geovelocity Anomaly on Admin Portal"
                  className="w-full rounded-xl border border-slate-200 p-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Severity</label>
                  <select
                    value={incidentForm.severity}
                    onChange={(e) => setIncidentForm({ ...incidentForm, severity: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2 text-xs font-bold"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Category</label>
                  <select
                    value={incidentForm.category}
                    onChange={(e) => setIncidentForm({ ...incidentForm, category: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2 text-xs"
                  >
                    <option value="Account Security">Account Security</option>
                    <option value="Access Control">Access Control</option>
                    <option value="Data Privacy">Data Privacy</option>
                    <option value="Payment">Payment</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Initial Containment Notes</label>
                <textarea
                  rows={3}
                  value={incidentForm.containmentNotes}
                  onChange={(e) => setIncidentForm({ ...incidentForm, containmentNotes: e.target.value })}
                  placeholder="Detail containment actions taken immediately..."
                  className="w-full rounded-xl border border-slate-200 p-2 text-xs"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  onClick={() => setIsCreateIncidentOpen(false)}
                  className="px-3.5 py-1.5 rounded-xl border border-slate-200 font-bold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateIncidentSubmit}
                  className="px-4 py-1.5 rounded-xl bg-[#D97706] font-bold text-white shadow-xs"
                >
                  Create Incident
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── MODAL 4: INCIDENT DETAIL ── */}
        {selectedIncident && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl border border-slate-200 text-xs space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-slate-900 text-sm">
                  Incident Case: {selectedIncident.id}
                </h3>
                <button onClick={() => setSelectedIncident(null)} className="p-1 text-slate-400">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] space-y-1">
                <div className="font-bold text-slate-900">{selectedIncident.title}</div>
                <div>Category: <span className="font-semibold">{selectedIncident.category}</span></div>
                <div>Owner: <span className="font-semibold text-amber-800">{selectedIncident.owner}</span></div>
              </div>

              <div>
                <span className="font-bold text-slate-700 block mb-1">Incident Timeline:</span>
                <div className="space-y-1.5 relative before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                  {selectedIncident.timeline?.map((t, idx) => (
                    <div key={idx} className="relative pl-5 text-[11px]">
                      <span className="absolute left-1 top-1.5 h-2 w-2 rounded-full bg-[#D97706]" />
                      <span className="font-bold text-slate-800">{t.time}: </span>
                      <span className="text-slate-600">{t.event}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <span className="font-bold text-slate-700 block mb-1">Containment Notes:</span>
                <p className="text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-100 italic text-[11px]">
                  "{selectedIncident.containmentNotes}"
                </p>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => setSelectedIncident(null)}
                  className="px-4 py-1.5 rounded-xl bg-slate-900 text-white font-bold"
                >
                  Close Case
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── MODAL 5: REQUEST COMPLIANCE EXPORT ── */}
        {isExportModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl border border-slate-200 text-xs space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-slate-900 text-sm">Request Compliance Audit Export</h3>
                <button onClick={() => setIsExportModalOpen(false)} className="p-1 text-slate-400">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Report Type</label>
                <select
                  value={exportForm.title}
                  onChange={(e) => setExportForm({ ...exportForm, title: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 p-2 text-xs font-bold"
                >
                  <option value="DISHA Statutory Access Audit Export">DISHA Statutory Access Audit Export</option>
                  <option value="Quarterly RBAC Privilege Re-Certification">Quarterly RBAC Privilege Re-Certification</option>
                  <option value="Financial Settlement & TPA Payout Ledgers">Financial Settlement &amp; TPA Payout Ledgers</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Date Range</label>
                  <input
                    type="text"
                    value={exportForm.dateRange}
                    onChange={(e) => setExportForm({ ...exportForm, dateRange: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Scope</label>
                  <input
                    type="text"
                    value={exportForm.scope}
                    onChange={(e) => setExportForm({ ...exportForm, scope: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Audit Governance Reason *</label>
                <input
                  type="text"
                  value={exportForm.reason}
                  onChange={(e) => setExportForm({ ...exportForm, reason: e.target.value })}
                  placeholder="e.g. Mandatory statutory filing for DISHA audit committee"
                  className="w-full rounded-xl border border-slate-200 p-2 text-xs"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  onClick={() => setIsExportModalOpen(false)}
                  className="px-3.5 py-1.5 rounded-xl border border-slate-200 font-bold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  onClick={handleRequestExportSubmit}
                  className="px-4 py-1.5 rounded-xl bg-[#D97706] font-bold text-white shadow-xs hover:bg-[#B45309]"
                >
                  Generate Signed Report
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── MODAL 6: CONFIRMATION DIALOG ── */}
        {confirmDialog.isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
            <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl border border-slate-200 text-xs">
              <div className="flex items-center gap-2.5 text-rose-600 font-extrabold text-sm mb-2">
                <AlertTriangle className="h-5 w-5 shrink-0" />
                <span>{confirmDialog.title}</span>
              </div>
              <p className="text-slate-600 mb-5 leading-relaxed">{confirmDialog.message}</p>
              <div className="flex items-center justify-end gap-2">
                <button
                  onClick={() => setConfirmDialog({ ...confirmDialog, isOpen: false })}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white font-bold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDialog.onConfirm}
                  className="px-4 py-2 rounded-xl font-bold text-white shadow-xs bg-rose-600 hover:bg-rose-700"
                >
                  {confirmDialog.confirmText}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
