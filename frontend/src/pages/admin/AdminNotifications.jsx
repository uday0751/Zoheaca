import React, { useState, useEffect } from 'react';
import AdminLayout from './AdminLayout';
import AdminLoadingState from './components/AdminLoadingState';
import AdminErrorState from './components/AdminErrorState';
import AdminEmptyState from './components/AdminEmptyState';
import {
  Bell,
  Search,
  Plus,
  Send,
  CheckCircle2,
  Clock,
  Radio,
  Users,
  ShieldAlert,
  Smartphone,
  Check,
  AlertTriangle,
  X,
  Eye,
  Edit3,
  Copy,
  Trash2,
  Pause,
  Play,
  RotateCcw,
  Calendar,
  Layers,
  FileText,
  Activity,
  Sliders,
  Sparkles,
  ChevronDown,
  ChevronRight,
  ArrowRight,
  MessageSquare,
  Mail,
  Zap,
  Globe,
  Lock,
  ExternalLink,
  Monitor,
  CheckCheck,
  HelpCircle,
  Filter,
} from 'lucide-react';
import { broadcastNotification, listAllNotificationDeliveries, listAdminAuditLogs, getUserMetrics, BROADCAST_AUDIENCES } from '../../api/adminPg';
import { PG_USER_KEY } from '../../api/pgClient';

// Real backend enums (schema.prisma) this composer must stay inside —
// see backend/src/pg/controllers/adminController.js's broadcastNotification.
const CATEGORY_TO_REAL = {
  Transactional: 'system',
  'Appointment Reminder': 'appointment',
  'Account / Verification': 'account',
  'Operational Alert': 'system',
  Announcement: 'system',
  Campaign: 'message',
};
const AUDIENCE_TO_REAL_ROLE = {
  'All Registered Patients': 'patient',
  'Verified Consulting Doctors': 'doctor',
  'Hospital & Clinic Administrators': 'hospital',
  'Internal Operations & Clinical Staff': 'staff',
};

// Maps one broadcast_notification AdminAuditLog row into the row shape
// this page's existing table/detail-drawer JSX expects (see the original
// INITIAL_NOTIFICATIONS_LIST in data/notificationsData.js). Only fields
// with a real source are populated — see the honest-gap fields left
// undefined below (rely on this file's existing fallback rendering).
function mapAuditLogToBroadcastRow(log) {
  const titleMatch = log.description.match(/^Broadcast "(.*)" to \d+/);
  return {
    id: log.id,
    name: titleMatch ? titleMatch[1] : log.description,
    title: titleMatch ? titleMatch[1] : log.description,
    type: 'Broadcast',
    channel: 'In-App',
    secondaryChannel: null,
    audience: log.metadata?.audience || 'Unknown',
    audienceCount: log.metadata?.recipientCount || 0,
    // Broadcasts send synchronously — there is no queued/paused/draft
    // state in the real backend, only "it was sent".
    status: 'Sent',
    createdBy: { name: log.admin?.name || 'Admin', role: 'Administrator' },
    scheduledAt: null,
    sentAt: new Date(log.createdAt).toLocaleString(),
    sentAtRaw: log.createdAt,
    deliverySummary: null, // lazy-loaded into the detail drawer only
    body: null, // lazy-loaded (real message content) when the drawer opens
    ctaLabel: null,
    ctaUrl: null,
    timeline: [{ event: 'Broadcast sent', time: new Date(log.createdAt).toLocaleString(), actor: log.admin?.name || 'Admin' }],
  };
}

export default function AdminNotifications() {
  // ── Navigation Tabs ──
  const [activeTab, setActiveTab] = useState('all'); // all | create | scheduled | templates | delivery | preferences

  // ── Real broadcast history (admin_broadcast AdminAuditLog rows) ──
  const [notifications, setNotifications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorState, setErrorState] = useState(null);

  const fetchBroadcastHistory = async () => {
    setIsLoading(true);
    setErrorState(null);
    try {
      const data = await listAdminAuditLogs({ targetType: 'notification_broadcast', limit: 50 });
      setNotifications(data.logs.map(mapAuditLogToBroadcastRow));
    } catch (err) {
      setErrorState(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBroadcastHistory();
  }, []);

  // ── Real per-role audience sizes (for the composer's reach estimate) ──
  const [audienceCounts, setAudienceCounts] = useState({});
  useEffect(() => {
    Promise.all(
      ['patient', 'doctor', 'hospital', 'staff'].map((role) => getUserMetrics(role).then((m) => [role, m.total])),
    )
      .then((pairs) => setAudienceCounts(Object.fromEntries(pairs)))
      .catch(() => {});
  }, []);

  // Templates and scheduling have no backend model — always empty, never
  // fabricated (see the 'scheduled'/'templates' tab bodies below).
  const [scheduledList] = useState([]);
  const [templates] = useState([]);

  // ── Real aggregate delivery stats (admin-broadcast deliveries only) ──
  // Four cheap COUNT-only queries rather than fetching every row.
  const [deliveryStats, setDeliveryStats] = useState(null);
  const [isDeliveryStatsLoading, setIsDeliveryStatsLoading] = useState(true);
  const fetchDeliveryStats = async () => {
    setIsDeliveryStatsLoading(true);
    try {
      const [total, delivered, read, failed] = await Promise.all([
        listAllNotificationDeliveries({ type: 'admin_broadcast', limit: 1 }),
        listAllNotificationDeliveries({ type: 'admin_broadcast', status: 'delivered', limit: 1 }),
        listAllNotificationDeliveries({ type: 'admin_broadcast', status: 'read', limit: 1 }),
        listAllNotificationDeliveries({ type: 'admin_broadcast', status: 'failed', limit: 1 }),
      ]);
      const sent = total.total;
      const succeeded = delivered.total + read.total;
      setDeliveryStats({
        sent, delivered: succeeded, read: read.total, failed: failed.total,
        ratePct: sent > 0 ? Math.round((succeeded / sent) * 1000) / 10 : null,
      });
    } catch {
      setDeliveryStats(null);
    } finally {
      setIsDeliveryStatsLoading(false);
    }
  };
  useEffect(() => {
    fetchDeliveryStats();
  }, []);

  // ── Real per-channel delivery breakdown (Tab 5) — same cheap COUNT
  // pattern as fetchDeliveryStats above, one pair of queries per
  // NotificationChannel value. Lazy: only fetched once the tab is opened.
  const [channelDeliveryStats, setChannelDeliveryStats] = useState(null);
  const [isChannelStatsLoading, setIsChannelStatsLoading] = useState(false);
  const [channelStatsLoaded, setChannelStatsLoaded] = useState(false);
  const fetchChannelDeliveryStats = async () => {
    setIsChannelStatsLoading(true);
    try {
      const channels = [
        { id: 'in_app', label: 'In-App', color: 'bg-blue-500' },
        { id: 'whatsapp', label: 'WhatsApp', color: 'bg-amber-500' },
        { id: 'sms', label: 'SMS', color: 'bg-cyan-500' },
        { id: 'email', label: 'Email', color: 'bg-purple-500' },
      ];
      const results = await Promise.all(
        channels.map((ch) =>
          Promise.all([
            listAllNotificationDeliveries({ type: 'admin_broadcast', channel: ch.id, limit: 1 }),
            listAllNotificationDeliveries({ type: 'admin_broadcast', channel: ch.id, status: 'delivered', limit: 1 }),
            listAllNotificationDeliveries({ type: 'admin_broadcast', channel: ch.id, status: 'read', limit: 1 }),
          ]),
        ),
      );
      const grandTotal = results.reduce((sum, [total]) => sum + total.total, 0);
      setChannelDeliveryStats(
        channels
          .map((ch, idx) => {
            const [total, delivered, read] = results[idx];
            const succeeded = delivered.total + read.total;
            return {
              ...ch,
              count: total.total,
              percentage: grandTotal > 0 ? Math.round((total.total / grandTotal) * 1000) / 10 : 0,
              rate: total.total > 0 ? `${Math.round((succeeded / total.total) * 1000) / 10}%` : '—',
            };
          })
          .filter((ch) => ch.count > 0),
      );
    } catch {
      setChannelDeliveryStats(null);
    } finally {
      setIsChannelStatsLoading(false);
    }
  };

  // ── Real failure-reason breakdown (Tab 5) — groups actual failed
  // NotificationDelivery.errorMessage values client-side (up to 100 most
  // recent failures). No "recommended action" is fabricated — the backend
  // records only the raw provider error, nothing prescriptive.
  const [failureBreakdown, setFailureBreakdown] = useState(null);
  const [isFailureBreakdownLoading, setIsFailureBreakdownLoading] = useState(false);
  const fetchFailureBreakdown = async () => {
    setIsFailureBreakdownLoading(true);
    try {
      const data = await listAllNotificationDeliveries({ type: 'admin_broadcast', status: 'failed', limit: 100 });
      const counts = new Map();
      data.deliveries.forEach((d) => {
        const reason = d.errorMessage || 'Unspecified delivery failure';
        counts.set(reason, (counts.get(reason) || 0) + 1);
      });
      const sampleSize = data.deliveries.length;
      setFailureBreakdown(
        Array.from(counts.entries())
          .map(([reason, count]) => ({
            reason,
            count,
            percentage: sampleSize > 0 ? Math.round((count / sampleSize) * 1000) / 10 : 0,
          }))
          .sort((a, b) => b.count - a.count),
      );
    } catch {
      setFailureBreakdown(null);
    } finally {
      setIsFailureBreakdownLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'delivery' && !channelStatsLoaded) {
      setChannelStatsLoaded(true);
      fetchChannelDeliveryStats();
      fetchFailureBreakdown();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  // ── Toast Notification ──
  const [toastMsg, setToastMsg] = useState(null);
  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // ── Tab 1: All Notifications Filters ──
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [channelFilter, setChannelFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [audienceFilter, setAudienceFilter] = useState('All');

  // ── Tab 2: Create Notification Multi-Step Composer State ──
  const [composerStep, setComposerStep] = useState(1);
  const [composerForm, setComposerForm] = useState({
    name: '',
    type: 'Transactional',
    audience: 'All Registered Patients',
    customSegment: '',
    excludeOptedOut: true,
    channel: 'In-App',
    secondaryChannel: 'None',
    fallbackEnabled: true,
    title: '',
    body: '',
    ctaLabel: 'View Details',
    ctaUrl: '/patient/appointments',
    language: 'English (EN)',
    internalNotes: '',
    scheduleTiming: 'now', // now | later
    scheduledDate: '2026-09-10',
    scheduledTime: '09:00',
    timezone: 'IST (UTC+05:30)',
  });

  // ── Modal & Drawer States ──
  // 1. Notification Detail Drawer
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [isDetailDrawerOpen, setIsDetailDrawerOpen] = useState(false);

  // 2. Public Preview Modal
  const [previewNotification, setPreviewNotification] = useState(null);
  const [previewViewport, setPreviewViewport] = useState('mobile'); // mobile | desktop

  // 3. Reschedule Modal
  const [isRescheduleModalOpen, setIsRescheduleModalOpen] = useState(false);
  const [reschedulingItem, setReschedulingItem] = useState(null);
  const [newScheduleDate, setNewScheduleDate] = useState('');
  const [newScheduleTime, setNewScheduleTime] = useState('');

  // 4. Template Modal
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [templateForm, setTemplateForm] = useState({
    name: '',
    channel: 'WhatsApp',
    category: 'Transactional',
    language: 'English (EN)',
    content: '',
  });

  // 5. Confirmation Dialog
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'Confirm',
    tone: 'danger', // danger | primary
    onConfirm: () => {},
  });

  // ── Helper Handlers ──

  // Open Detail Drawer
  // Opens the detail drawer immediately with what the list row already
  // has, then lazily fetches the REAL per-recipient delivery breakdown
  // and message body for that broadcast — matched by a tight timestamp
  // window around when it was sent (a broadcast fans out into one
  // Notification row per recipient, all created within milliseconds of
  // each other; there is no single shared "notification id" to join on).
  const handleOpenDetail = async (notif) => {
    setSelectedNotification(notif);
    setIsDetailDrawerOpen(true);
    if (!notif.sentAtRaw || notif.deliverySummary) return;
    try {
      const from = new Date(new Date(notif.sentAtRaw).getTime() - 2000).toISOString();
      const to = new Date(new Date(notif.sentAtRaw).getTime() + 5000).toISOString();
      const data = await listAllNotificationDeliveries({ type: 'admin_broadcast', notificationCreatedFrom: from, notificationCreatedTo: to, limit: 100 });
      const rows = data.deliveries;
      const summary = {
        sent: data.total,
        delivered: rows.filter((r) => ['delivered', 'read'].includes(r.status)).length,
        read: rows.filter((r) => r.status === 'read').length,
        failed: rows.filter((r) => r.status === 'failed').length,
        rate: data.total > 0 ? `${Math.round((rows.filter((r) => r.status !== 'failed').length / rows.length) * 1000) / 10}%` : 'N/A',
        cappedAt100: data.total > 100,
      };
      const body = rows[0]?.notification?.message || null;
      setSelectedNotification((prev) => (prev?.id === notif.id ? { ...prev, deliverySummary: summary, body } : prev));
    } catch {
      // Leave the drawer showing what we already have — the list row's
      // real fields still render fine without the lazy breakdown.
    }
  };

  // Open Preview Modal
  const handleOpenPreview = (notif) => {
    setPreviewNotification(notif);
    setPreviewViewport('mobile');
  };

  // Duplicate — there is no persisted "draft" concept in the real
  // backend (broadcasts send synchronously), so this only pre-fills the
  // composer with the real title; the body isn't reconstructed here
  // (only available once the detail drawer has lazy-loaded it).
  const handleDuplicate = (notif) => {
    setComposerForm((prev) => ({ ...prev, name: `${notif.name} (Copy)`, title: notif.title, body: notif.body || '' }));
    setComposerStep(1);
    setActiveTab('create');
    showToast(notif.body ? `Loaded "${notif.name}" into the composer.` : `Loaded the title from "${notif.name}" — open its detail view first to also copy the message body.`);
  };

  // Pause/Resume and Archive have no real backend state — a sent
  // broadcast is a finished, immutable fact (see the AdminAuditLog it
  // wrote). Rather than silently fabricate a status change, say so.
  const handleTogglePause = () => {
    showToast('Broadcasts send immediately and cannot be paused after the fact — there is no queued/in-flight state to pause.');
  };

  const handleArchive = () => {
    showToast('Archiving is not supported — broadcast history is a permanent admin audit record.');
  };

  // Reschedule Trigger
  // Scheduling has no backend model (see the 'scheduled' tab's empty
  // state below) — these two are unreachable from the UI now, kept only
  // so the (dead) modal markup below doesn't reference missing setters.
  const handleOpenReschedule = () => {};
  const handleSaveReschedule = () => {};
  const handleCancelScheduled = () => {};

  const [isSending, setIsSending] = useState(false);

  // Real dispatch: only 'now' + 'In-App' actually sends anywhere — see
  // the honest caption in Step 2/4 of the composer JSX. 'Save Draft' and
  // 'Schedule for Later' are not persisted anywhere real (no draft or
  // scheduling model exists), so both are handled as an honest refusal
  // rather than a silent fake success.
  const doSendBroadcast = async () => {
    const role = AUDIENCE_TO_REAL_ROLE[composerForm.audience];
    if (!role) {
      showToast('This audience segment has no real backend targeting — pick one of the four role-based audiences to actually send.');
      return;
    }
    setIsSending(true);
    try {
      const { recipientCount } = await broadcastNotification({
        audience: role,
        title: composerForm.title.trim(),
        message: composerForm.body.trim(),
        category: CATEGORY_TO_REAL[composerForm.type] || 'system',
        priority: 'normal',
        actionUrl: composerForm.ctaUrl,
      });
      showToast(`Sent to ${recipientCount} real recipient(s).`);
      setComposerStep(1);
      setComposerForm((prev) => ({ ...prev, name: '', title: '', body: '' }));
      setActiveTab('all');
      fetchBroadcastHistory();
      fetchDeliveryStats();
    } catch (err) {
      showToast(err.response?.data?.message || 'Broadcast failed.');
    } finally {
      setIsSending(false);
    }
  };

  const handleSaveComposer = (isScheduleSubmit = false) => {
    if (!composerForm.title.trim() || !composerForm.body.trim()) {
      showToast('Please complete required fields (Title, Message Body).');
      return;
    }
    if (!isScheduleSubmit) {
      showToast('Drafts are not persisted — there is no draft storage in the backend. Use "Dispatch Now" when ready to send for real.');
      return;
    }
    if (composerForm.scheduleTiming !== 'now') {
      showToast('Scheduling isn\'t supported yet — there is no notification-scheduling system in the backend. Choose "Send Immediately" to actually dispatch this.');
      return;
    }
    setConfirmDialog({
      isOpen: true,
      title: 'Send Broadcast Now?',
      message: `This sends a real in-app notification to every ${composerForm.audience} account right now. This cannot be undone.`,
      confirmText: 'Send Now',
      tone: 'danger',
      onConfirm: () => {
        setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
        doSendBroadcast();
      },
    });
  };

  // Sends a REAL notification, scoped to only the current admin's own
  // account (via broadcastNotification's explicit userIds path) — a
  // genuine test send rather than a fabricated "delivered" toast.
  const handleSendTest = async () => {
    if (!composerForm.title.trim() || !composerForm.body.trim()) {
      showToast('Add a title and message body first.');
      return;
    }
    let currentAdminId;
    try {
      currentAdminId = JSON.parse(localStorage.getItem(PG_USER_KEY))?.id;
    } catch {
      currentAdminId = null;
    }
    if (!currentAdminId) {
      showToast('Could not identify your admin account for a test send.');
      return;
    }
    try {
      await broadcastNotification({
        userIds: [currentAdminId],
        title: `[TEST] ${composerForm.title.trim()}`,
        message: composerForm.body.trim(),
        category: CATEGORY_TO_REAL[composerForm.type] || 'system',
      });
      showToast('Real test notification sent to your own admin account (check the bell icon).');
    } catch (err) {
      showToast(err.response?.data?.message || 'Test send failed.');
    }
  };

  // Templates have no backend model — see the 'templates' tab's empty
  // state below. handleUseTemplate is unreachable (the template list is
  // always empty, so no row exists to click "Use in Composer" on) — kept
  // only so no dangling reference remains. handleSaveTemplate IS reachable
  // (the "Create Template" button opens the modal regardless of the empty
  // list), so it gives an honest refusal instead of a silent no-op.
  const handleUseTemplate = () => {};
  const handleSaveTemplate = () => {
    setIsTemplateModalOpen(false);
    showToast('Templates are not persisted — there is no template storage in the backend yet.');
  };

  // ── Filtered Data Computations ──
  const filteredNotifications = notifications.filter((notif) => {
    const matchSearch =
      notif.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      notif.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      notif.createdBy.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchStatus = statusFilter === 'All' || notif.status === statusFilter;
    const matchChannel = channelFilter === 'All' || notif.channel === channelFilter;
    const matchType = typeFilter === 'All' || notif.type === typeFilter;
    const matchAudience = audienceFilter === 'All' || notif.audience.includes(audienceFilter);
    return matchSearch && matchStatus && matchChannel && matchType && matchAudience;
  });

  // Status Badge Helper
  const getStatusBadge = (status) => {
    switch (status) {
      case 'Sent':
      case 'Approved':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'Sending':
        return 'bg-teal-50 text-teal-800 border-teal-200 animate-pulse';
      case 'Scheduled':
        return 'bg-purple-50 text-purple-800 border-purple-200';
      case 'In Review':
      case 'Pending Review':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'Draft':
        return 'bg-slate-100 text-slate-700 border-slate-200';
      case 'Paused':
        return 'bg-orange-50 text-orange-800 border-orange-200';
      case 'Failed':
        return 'bg-rose-50 text-rose-800 border-rose-200 font-bold';
      case 'Archived':
        return 'bg-zinc-100 text-zinc-600 border-zinc-300';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  const getChannelIcon = (channel) => {
    switch (channel) {
      case 'In-App':
        return <Smartphone className="h-3.5 w-3.5 text-emerald-600" />;
      case 'WhatsApp':
        return <MessageSquare className="h-3.5 w-3.5 text-teal-600" />;
      case 'SMS':
        return <Zap className="h-3.5 w-3.5 text-blue-600" />;
      case 'Email':
        return <Mail className="h-3.5 w-3.5 text-purple-600" />;
      default:
        return <Bell className="h-3.5 w-3.5 text-slate-600" />;
    }
  };

  return (
    <AdminLayout activeTitle="Notifications">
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
              <Bell className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                  Notifications
                </h1>
                <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800 border border-emerald-200">
                  FCM + WhatsApp Engine Active
                </span>
                <span className="inline-flex items-center rounded-full bg-purple-50 px-2.5 py-0.5 text-[10px] font-extrabold text-purple-800 border border-purple-200">
                  {scheduledList.length} Scheduled
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Create, schedule, and monitor platform communications.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Secondary Action: Notification Settings */}
            <button
              onClick={() => setActiveTab('preferences')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-2xs transition-all"
            >
              <Sliders className="h-4 w-4 text-slate-500" />
              <span>Notification Settings</span>
            </button>

            {/* Primary Action: Create Notification */}
            <button
              onClick={() => {
                setActiveTab('create');
                setComposerStep(1);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#D97706] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#B45309] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus className="h-4 w-4" />
              <span>Create Notification</span>
            </button>
          </div>
        </div>

        {/* ── 2. Summary KPI Cards ── */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {/* 1. Sent This Period */}
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Sent This Period
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-50 text-[#0FA87A]">
                <Send className="h-3 w-3" />
              </span>
            </div>
            <div className="text-lg font-black text-slate-900 mt-1">
              {isDeliveryStatsLoading || !deliveryStats ? '—' : deliveryStats.sent.toLocaleString()}
            </div>
            <div className="text-[10px] font-bold text-emerald-700 mt-0.5">
              Real recipients across all broadcasts sent
            </div>
          </div>

          {/* 2. Scheduled — honest gap, no scheduling system exists */}
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Scheduled</span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-purple-50 text-purple-700">
                <Clock className="h-3 w-3" />
              </span>
            </div>
            <div className="text-lg font-black text-slate-900 mt-1">
              {scheduledList.length} Queues
            </div>
            <div className="text-[10px] font-bold text-slate-400 mt-0.5">
              Scheduling isn't implemented yet
            </div>
          </div>

          {/* 3. Delivery Rate */}
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Delivery Rate
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                <CheckCheck className="h-3 w-3" />
              </span>
            </div>
            <div className="text-lg font-black text-slate-900 mt-1">
              {isDeliveryStatsLoading || !deliveryStats || deliveryStats.ratePct === null ? '—' : `${deliveryStats.ratePct}%`}
            </div>
            <div className="text-[10px] font-bold text-teal-700 mt-0.5">
              In-app broadcast channel only
            </div>
          </div>

          {/* 4. Failed Deliveries */}
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Failed Deliveries
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-rose-50 text-rose-700">
                <AlertTriangle className="h-3 w-3" />
              </span>
            </div>
            <div className="text-lg font-black text-slate-900 mt-1">
              {isDeliveryStatsLoading || !deliveryStats ? '—' : deliveryStats.failed.toLocaleString()}
            </div>
            <div className="text-[10px] font-bold text-rose-700 mt-0.5">
              Across all broadcasts sent
            </div>
          </div>

          {/* 5. Drafts Awaiting Review — honest gap, no draft storage exists */}
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs col-span-2 md:col-span-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Drafts in Review
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                <Edit3 className="h-3 w-3" />
              </span>
            </div>
            <div className="text-lg font-black text-slate-900 mt-1">
              0 Items
            </div>
            <div className="text-[10px] font-bold text-slate-400 mt-0.5">
              Draft storage isn't implemented yet
            </div>
          </div>
        </div>

        {/* ── 3. Main Navigation Tabs ── */}
        <div className="flex items-center gap-1.5 overflow-x-auto p-1.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
          {[
            { id: 'all', label: 'All Notifications', icon: Bell, count: notifications.length },
            { id: 'create', label: 'Create Notification', icon: Plus },
            { id: 'scheduled', label: 'Scheduled', icon: Clock, count: scheduledList.length },
            { id: 'templates', label: 'Templates', icon: Layers, count: templates.length },
            { id: 'delivery', label: 'Delivery & Engagement', icon: Activity },
            { id: 'preferences', label: 'Preferences', icon: Sliders },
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
                      isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* ── TAB 1: ALL NOTIFICATIONS ── */}
        {activeTab === 'all' && (
          <div className="space-y-3">
            {/* Search & Filters */}
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search notifications by title, audience, or owner..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Channel Filter */}
                <select
                  value={channelFilter}
                  onChange={(e) => setChannelFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs text-slate-700 focus:bg-white focus:border-[#D97706] focus:outline-none font-medium"
                >
                  <option value="All">All Channels</option>
                  <option value="In-App">In-App Push</option>
                  <option value="WhatsApp">WhatsApp</option>
                  <option value="SMS">SMS</option>
                  <option value="Email">Email</option>
                </select>

                {/* Type Filter */}
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs text-slate-700 focus:bg-white focus:border-[#D97706] focus:outline-none font-medium"
                >
                  <option value="All">All Types</option>
                  <option value="Transactional">Transactional</option>
                  <option value="Appointment Reminder">Appointment Reminder</option>
                  <option value="Account / Verification">Account / Verification</option>
                  <option value="Operational Alert">Operational Alert</option>
                  <option value="Announcement">Announcement</option>
                  <option value="Campaign">Campaign</option>
                </select>

                {/* Status Filter */}
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs text-slate-700 focus:bg-white focus:border-[#D97706] focus:outline-none font-medium"
                >
                  <option value="All">All Statuses</option>
                  <option value="Sent">Sent</option>
                  <option value="Sending">Sending</option>
                  <option value="Scheduled">Scheduled</option>
                  <option value="In Review">In Review</option>
                  <option value="Draft">Draft</option>
                  <option value="Paused">Paused</option>
                  <option value="Archived">Archived</option>
                </select>
              </div>
            </div>

            {/* Table */}
            <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead>
                    <tr className="border-b border-slate-100 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 bg-slate-50/60">
                      <th className="py-3 px-3.5 rounded-l-xl">Notification &amp; Title</th>
                      <th className="py-3 px-3">Audience</th>
                      <th className="py-3 px-3">Channel &amp; Type</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3">Scheduled / Sent</th>
                      <th className="py-3 px-3">Delivery Rate</th>
                      <th className="py-3 px-3.5 text-right rounded-r-xl">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {isLoading ? (
                      <tr>
                        <td colSpan={7} className="py-10">
                          <AdminLoadingState message="Loading broadcast history..." />
                        </td>
                      </tr>
                    ) : errorState ? (
                      <tr>
                        <td colSpan={7} className="py-10">
                          <AdminErrorState message={errorState} onRetry={fetchBroadcastHistory} />
                        </td>
                      </tr>
                    ) : filteredNotifications.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-400">
                          No notifications found matching your search and filter criteria.
                        </td>
                      </tr>
                    ) : (
                      filteredNotifications.map((notif) => (
                        <tr key={notif.id} className="hover:bg-amber-50/20 transition-colors">
                          <td className="py-3 px-3.5 max-w-xs">
                            <div className="font-bold text-slate-900 text-xs truncate">
                              {notif.name}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate mt-0.5">
                              {notif.title}
                            </div>
                          </td>
                          <td className="py-3 px-3 max-w-[180px]">
                            <div className="font-semibold text-slate-800 text-xs truncate">
                              {notif.audience}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              ~{notif.audienceCount.toLocaleString()} recipients
                            </div>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <div className="flex items-center gap-1.5 font-semibold text-slate-800 text-xs">
                              {getChannelIcon(notif.channel)}
                              <span>{notif.channel}</span>
                              {notif.secondaryChannel && (
                                <span className="text-[10px] text-slate-400 font-normal">
                                  +{notif.secondaryChannel}
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-400 mt-0.5">{notif.type}</div>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-extrabold border ${getStatusBadge(
                                notif.status
                              )}`}
                            >
                              {notif.status}
                            </span>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <div className="text-slate-800 font-medium text-xs">
                              {notif.sentAt || notif.scheduledAt}
                            </div>
                            <div className="text-[10px] text-slate-400">by {notif.createdBy.name}</div>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <div className="font-extrabold text-slate-900 text-xs">
                              {notif.deliverySummary.rate}
                            </div>
                            {notif.deliverySummary.delivered > 0 && (
                              <div className="text-[10px] text-slate-400">
                                {notif.deliverySummary.delivered.toLocaleString()} delivered
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              {/* Detail Drawer */}
                              <button
                                onClick={() => handleOpenDetail(notif)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-[#D97706] hover:bg-amber-50 transition-colors"
                                title="View Delivery Analytics & Metadata"
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </button>

                              {/* Preview Message */}
                              <button
                                onClick={() => handleOpenPreview(notif)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                                title="Preview Message Format"
                              >
                                <Smartphone className="h-3.5 w-3.5" />
                              </button>

                              {/* Pause / Resume */}
                              {notif.status === 'Scheduled' || notif.status === 'Paused' ? (
                                <button
                                  onClick={() => handleTogglePause(notif)}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-orange-600 hover:bg-orange-50 transition-colors"
                                  title={notif.status === 'Paused' ? 'Resume Queue' : 'Pause Queue'}
                                >
                                  {notif.status === 'Paused' ? (
                                    <Play className="h-3.5 w-3.5" />
                                  ) : (
                                    <Pause className="h-3.5 w-3.5" />
                                  )}
                                </button>
                              ) : null}

                              {/* Duplicate */}
                              <button
                                onClick={() => handleDuplicate(notif)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                                title="Duplicate as Draft"
                              >
                                <Copy className="h-3.5 w-3.5" />
                              </button>

                              {/* Archive */}
                              <button
                                onClick={() => handleArchive(notif)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                                title="Archive"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 2: CREATE NOTIFICATION (GUIDED MULTI-STEP COMPOSER) ── */}
        {activeTab === 'create' && (
          <div className="space-y-4">
            {/* Step Progress Bar */}
            <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
              <div className="flex items-center justify-between max-w-2xl mx-auto">
                {[
                  { step: 1, label: 'Audience & Scope' },
                  { step: 2, label: 'Delivery Channels' },
                  { step: 3, label: 'Message & Content' },
                  { step: 4, label: 'Schedule & Review' },
                ].map((s, idx) => (
                  <div key={s.step} className="flex items-center gap-2">
                    <button
                      onClick={() => setComposerStep(s.step)}
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-black transition-all ${
                        composerStep === s.step
                          ? 'bg-[#D97706] text-white shadow-2xs'
                          : composerStep > s.step
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {composerStep > s.step ? <Check className="h-3.5 w-3.5" /> : s.step}
                    </button>
                    <span
                      className={`text-xs font-bold hidden sm:inline ${
                        composerStep === s.step ? 'text-slate-900' : 'text-slate-400'
                      }`}
                    >
                      {s.label}
                    </span>
                    {idx < 3 && <ChevronRight className="h-4 w-4 text-slate-300 ml-2 hidden sm:inline" />}
                  </div>
                ))}
              </div>
            </div>

            {/* Step Content Container */}
            <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs max-w-3xl mx-auto text-xs space-y-5">
              {/* ── Step 1: Audience ── */}
              {composerStep === 1 && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      Step 1: Select Target Recipient Audience
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Choose which platform segment or cohort will receive this communication.
                    </p>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Campaign / Notice Name *</label>
                    <input
                      type="text"
                      value={composerForm.name}
                      onChange={(e) => setComposerForm({ ...composerForm, name: e.target.value })}
                      placeholder="e.g. OPD Telehealth Waiting Room Alert"
                      className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 focus:border-[#D97706] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Communication Category</label>
                      <select
                        value={composerForm.type}
                        onChange={(e) => setComposerForm({ ...composerForm, type: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 focus:border-[#D97706] focus:outline-none"
                      >
                        <option value="Transactional">Transactional (Critical Clinical Notices)</option>
                        <option value="Appointment Reminder">Appointment Reminder</option>
                        <option value="Account / Verification">Account / Verification</option>
                        <option value="Operational Alert">Operational Alert</option>
                        <option value="Announcement">Platform Announcement</option>
                        <option value="Campaign">Preventive Health Campaign</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Target Audience</label>
                      <select
                        value={composerForm.audience}
                        onChange={(e) => setComposerForm({ ...composerForm, audience: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 focus:border-[#D97706] focus:outline-none font-bold"
                      >
                        <option value="All Registered Patients">
                          All Registered Patients {audienceCounts.patient != null ? `(${audienceCounts.patient.toLocaleString()})` : ''}
                        </option>
                        <option value="Verified Consulting Doctors">
                          Verified Consulting Doctors {audienceCounts.doctor != null ? `(${audienceCounts.doctor.toLocaleString()})` : ''}
                        </option>
                        <option value="Hospital & Clinic Administrators">
                          Hospital Administrators {audienceCounts.hospital != null ? `(${audienceCounts.hospital.toLocaleString()})` : ''}
                        </option>
                        <option value="Internal Operations & Clinical Staff">
                          Internal Operations Staff {audienceCounts.staff != null ? `(${audienceCounts.staff.toLocaleString()})` : ''}
                        </option>
                        <option value="Custom Filter Segment" disabled>
                          Custom Filter Segment — not supported yet
                        </option>
                      </select>
                    </div>
                  </div>

                  {/* Recipient Estimate Card — real per-role counts, live from the database */}
                  <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-[#D97706]" />
                      <span className="font-bold text-slate-800">Real Reachable Recipients:</span>
                    </div>
                    <span className="font-black text-[#D97706] text-sm">
                      {(() => {
                        const role = AUDIENCE_TO_REAL_ROLE[composerForm.audience];
                        const count = role ? audienceCounts[role] : undefined;
                        return count != null ? `${count.toLocaleString()} ${role}(s)` : 'Not a real, sendable audience';
                      })()}
                    </span>
                  </div>

                  {/* Opt-out Guard */}
                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                    <div className="space-y-0.5">
                      <div className="font-bold text-slate-800">Auto-Exclude Opted-Out Profiles</div>
                      <div className="text-[11px] text-slate-500">
                        Automatically suppresses numbers on DND or WhatsApp unsubscribed registries.
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={composerForm.excludeOptedOut}
                      onChange={(e) => setComposerForm({ ...composerForm, excludeOptedOut: e.target.checked })}
                      className="h-4 w-4 accent-[#D97706] rounded"
                    />
                  </div>
                </div>
              )}

              {/* ── Step 2: Channel ── */}
              {composerStep === 2 && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      Step 2: Choose Primary &amp; Fallback Dispatch Channels
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Select delivery pipelines configured with active consent and carrier routing.
                    </p>
                  </div>

                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800 font-semibold">
                    Only In-App delivers for real from this broadcast tool right now — it's the one channel
                    Phase 7 finished end-to-end. WhatsApp/SMS/Email are shown for layout but not wired here.
                  </div>

                  {/* Primary Channel Selection */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      {
                        id: 'In-App',
                        name: 'In-App & Mobile Push (FCM)',
                        desc: 'Instant delivery to active devices with zero SMS cost.',
                        icon: Smartphone,
                        badge: 'Real — Wired',
                        disabled: false,
                      },
                      {
                        id: 'WhatsApp',
                        name: 'WhatsApp Business (Meta HSM)',
                        desc: 'Pre-approved high-engagement clinical template notifications.',
                        icon: MessageSquare,
                        badge: 'Not wired here',
                        disabled: true,
                      },
                      {
                        id: 'SMS',
                        name: 'Transactional SMS (DLT)',
                        desc: 'Guaranteed carrier-grade delivery for urgent OTPs & reminders.',
                        icon: Zap,
                        badge: 'Not wired here',
                        disabled: true,
                      },
                      {
                        id: 'Email',
                        name: 'Email (Amazon SES)',
                        desc: 'Detailed clinical reports, statements, and long-form notices.',
                        icon: Mail,
                        badge: 'Not wired here',
                        disabled: true,
                      },
                    ].map((ch) => {
                      const Icon = ch.icon;
                      const isSelected = composerForm.channel === ch.id;
                      return (
                        <div
                          key={ch.id}
                          onClick={() => !ch.disabled && setComposerForm({ ...composerForm, channel: ch.id })}
                          className={`p-3.5 rounded-xl border transition-all ${ch.disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'} ${
                            isSelected
                              ? 'border-[#D97706] bg-amber-50/50 ring-2 ring-amber-500/20'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <div className="flex items-center gap-2">
                              <Icon
                                className={`h-4 w-4 ${isSelected ? 'text-[#D97706]' : 'text-slate-500'}`}
                              />
                              <span className="font-extrabold text-slate-900">{ch.name}</span>
                            </div>
                            <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded ${ch.disabled ? 'text-slate-500 bg-slate-100' : 'text-amber-700 bg-amber-100/70'}`}>
                              {ch.badge}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500">{ch.desc}</p>
                        </div>
                      );
                    })}
                  </div>

                  {/* Secondary Channel Fallback — no real automatic
                      retry/failover mechanism exists, disabled entirely. */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2 opacity-50">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-bold text-slate-800">Smart Automatic Fallback Routing</div>
                        <div className="text-[11px] text-slate-500">
                          Not implemented — every send only ever uses the In-App channel above.
                        </div>
                      </div>
                      <input type="checkbox" checked={false} disabled className="h-4 w-4 rounded cursor-not-allowed" />
                    </div>
                  </div>
                </div>
              )}

              {/* ── Step 3: Content ── */}
              {composerStep === 3 && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      Step 3: Message Headline, Body &amp; Personalization
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Write notification copy and insert dynamic healthcare tokens.
                    </p>
                  </div>

                  {/* Template Quick Loader */}
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <span className="font-bold text-slate-700">Quick-Load Template:</span>
                    <select
                      onChange={(e) => {
                        const t = templates.find((tpl) => tpl.id === e.target.value);
                        if (t) handleUseTemplate(t);
                      }}
                      className="rounded-lg border border-slate-200 bg-white p-1 text-xs text-slate-800 focus:outline-none cursor-pointer"
                    >
                      <option value="">Select Pre-Approved Template...</option>
                      {templates.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.channel})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Headline / Subject Line *</label>
                    <input
                      type="text"
                      value={composerForm.title}
                      onChange={(e) => setComposerForm({ ...composerForm, title: e.target.value })}
                      placeholder="e.g. Your Video Consultation Token is Ready"
                      className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 focus:border-[#D97706] focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="font-bold text-slate-700">Message Body Content *</label>
                      <span className="text-[10px] text-slate-400">
                        {composerForm.body.length} characters
                      </span>
                    </div>
                    <textarea
                      rows={4}
                      value={composerForm.body}
                      onChange={(e) => setComposerForm({ ...composerForm, body: e.target.value })}
                      placeholder="Hello {{patient_name}}, your consultation with Dr. {{doctor_name}} is ready..."
                      className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 focus:border-[#D97706] focus:outline-none"
                    />
                  </div>

                  {/* Dynamic Token Inserters */}
                  <div>
                    <span className="font-bold text-slate-700 block mb-1">Insert Dynamic Variable:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { token: '{{patient_name}}', label: 'Patient Name' },
                        { token: '{{doctor_name}}', label: 'Doctor Name' },
                        { token: '{{token_number}}', label: 'Token #' },
                        { token: '{{hospital_name}}', label: 'Facility' },
                        { token: '{{appointment_date}}', label: 'Date' },
                      ].map((v) => (
                        <button
                          key={v.token}
                          type="button"
                          onClick={() =>
                            setComposerForm({
                              ...composerForm,
                              body: `${composerForm.body} ${v.token}`,
                            })
                          }
                          className="px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 text-[10px] font-bold text-slate-700 hover:bg-amber-50 hover:text-amber-800 hover:border-amber-200 transition-all"
                        >
                          + {v.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* CTA Details */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">CTA Action Button Label</label>
                      <input
                        type="text"
                        value={composerForm.ctaLabel}
                        onChange={(e) => setComposerForm({ ...composerForm, ctaLabel: e.target.value })}
                        placeholder="e.g. Join Waiting Room"
                        className="w-full rounded-xl border border-slate-200 p-2 text-xs text-slate-800 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Destination URL / Route</label>
                      <input
                        type="text"
                        value={composerForm.ctaUrl}
                        onChange={(e) => setComposerForm({ ...composerForm, ctaUrl: e.target.value })}
                        placeholder="e.g. /telehealth/room/{{token_number}}"
                        className="w-full rounded-xl border border-slate-200 p-2 text-xs font-mono text-slate-800 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* ── Step 4: Schedule & Review ── */}
              {composerStep === 4 && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      Step 4: Dispatch Timing &amp; Final Review
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Verify transmission parameters before sending or scheduling.
                    </p>
                  </div>

                  {/* Timing Choices */}
                  <div className="grid grid-cols-2 gap-3">
                    <div
                      onClick={() => setComposerForm({ ...composerForm, scheduleTiming: 'now' })}
                      className={`p-3.5 rounded-xl border cursor-pointer ${
                        composerForm.scheduleTiming === 'now'
                          ? 'border-[#D97706] bg-amber-50/50 ring-2 ring-amber-500/20'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="font-extrabold text-slate-900">Send Immediately</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Queue for instant carrier dispatch.
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 opacity-50 cursor-not-allowed">
                      <div className="font-extrabold text-slate-900">Schedule for Later</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Not implemented — there is no scheduling system in the backend yet.
                      </div>
                    </div>
                  </div>

                  {composerForm.scheduleTiming === 'later' && (
                    <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Scheduled Date</label>
                        <input
                          type="date"
                          value={composerForm.scheduledDate}
                          onChange={(e) =>
                            setComposerForm({ ...composerForm, scheduledDate: e.target.value })
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs text-slate-800 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Scheduled Time (IST)</label>
                        <input
                          type="time"
                          value={composerForm.scheduledTime}
                          onChange={(e) =>
                            setComposerForm({ ...composerForm, scheduledTime: e.target.value })
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs text-slate-800 focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {/* Summary Review Card */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                    <div className="font-bold text-slate-900">Transmission Summary Checklist:</div>
                    <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                      <div>
                        <span className="font-semibold">Audience: </span>
                        <span>{composerForm.audience}</span>
                      </div>
                      <div>
                        <span className="font-semibold">Channel: </span>
                        <span>{composerForm.channel}</span>
                      </div>
                      <div>
                        <span className="font-semibold">Type: </span>
                        <span>{composerForm.type}</span>
                      </div>
                      <div>
                        <span className="font-semibold">Real Reach: </span>
                        <span>
                          {(() => {
                            const role = AUDIENCE_TO_REAL_ROLE[composerForm.audience];
                            const count = role ? audienceCounts[role] : undefined;
                            return count != null ? `${count.toLocaleString()} accounts (in-app only)` : 'Not a real, sendable audience';
                          })()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ── Navigation Buttons ── */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <div>
                  {composerStep > 1 && (
                    <button
                      type="button"
                      onClick={() => setComposerStep(composerStep - 1)}
                      className="px-3.5 py-2 rounded-xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50"
                    >
                      Back
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSendTest}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Send Test Push
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveComposer(false)}
                    className="px-3.5 py-2 rounded-xl border border-amber-200 bg-amber-50 font-bold text-amber-800 hover:bg-amber-100"
                  >
                    Save Draft
                  </button>
                  {composerStep < 4 ? (
                    <button
                      type="button"
                      onClick={() => setComposerStep(composerStep + 1)}
                      className="px-4 py-2 rounded-xl bg-[#D97706] font-bold text-white shadow-xs hover:bg-[#B45309]"
                    >
                      Continue
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSaveComposer(true)}
                      disabled={isSending}
                      className="px-4 py-2 rounded-xl bg-[#D97706] font-bold text-white shadow-xs hover:bg-[#B45309] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isSending ? 'Sending...' : 'Dispatch Now'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 3: SCHEDULED NOTIFICATIONS ── */}
        {activeTab === 'scheduled' && (
          <div className="space-y-3">
            {/* There is no notification-scheduling model in the backend
                (see handleSaveComposer's honest refusal on the "later"
                path) — this list can never have rows, so no timeframe or
                view-mode filter is shown for it. */}
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800">
              There is no notification-scheduling system in the backend yet — broadcasts can only be sent immediately (see "Create Notification"). This list will always be empty until that model exists.
            </div>

            {/* Scheduled Cards / List — dead code (scheduledList is always
                []), kept only so the JSX below has no dangling references. */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {scheduledList.map((sched) => (
                <div
                  key={sched.id}
                  className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between hover:border-purple-200 transition-colors"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-50 text-purple-700">
                          {getChannelIcon(sched.channel)}
                        </span>
                        <div>
                          <h4 className="font-extrabold text-slate-900 text-xs">{sched.name}</h4>
                          <span className="text-[10px] text-slate-400 font-mono">{sched.id}</span>
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[9px] font-extrabold border ${getStatusBadge(
                          sched.status
                        )}`}
                      >
                        {sched.status}
                      </span>
                    </div>

                    <div className="mt-3.5 space-y-1.5 text-[11px] text-slate-600">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-500">Scheduled Time:</span>
                        <span className="font-bold text-slate-900 flex items-center gap-1">
                          <Clock className="h-3 w-3 text-purple-600" />
                          <span>{sched.scheduledTime}</span>
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-500">Target Audience:</span>
                        <span className="font-medium text-slate-800">{sched.audience}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-500">Recipients:</span>
                        <span className="font-bold text-slate-900">
                          ~{sched.audienceCount.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[10px] text-slate-400">Owner: {sched.owner}</span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleOpenReschedule(sched)}
                        className="text-xs font-bold text-[#D97706] hover:underline"
                      >
                        Reschedule
                      </button>
                      <button
                        onClick={() => handleCancelScheduled(sched)}
                        className="text-xs font-bold text-rose-600 hover:underline"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── TAB 4: TEMPLATES LIBRARY ── */}
        {activeTab === 'templates' && (
          <div className="space-y-3">
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-slate-900 text-xs sm:text-sm">
                  Pre-Approved Communications &amp; HSM Library
                </h3>
                <p className="text-[11px] text-slate-500">
                  Standard clinical templates for automated appointment triggers and broadcast notices.
                </p>
              </div>

              <button
                onClick={() => {
                  setEditingTemplate(null);
                  setTemplateForm({
                    name: '',
                    channel: 'WhatsApp',
                    category: 'Transactional',
                    language: 'English (EN)',
                    content: '',
                  });
                  setIsTemplateModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#D97706] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-[#B45309]"
              >
                <Plus className="h-4 w-4" />
                <span>Create Template</span>
              </button>
            </div>

            {/* Templates Table — always empty: there is no template-storage
                model in the backend, so this is honestly disclosed rather
                than a silent blank table. */}
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800">
              There is no template storage in the backend yet — templates created here are not saved. This list will always be empty until that model exists.
            </div>
            <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead>
                    <tr className="border-b border-slate-100 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 bg-slate-50/60">
                      <th className="py-3 px-3.5 rounded-l-xl">Template Name &amp; Channel</th>
                      <th className="py-3 px-3">Category</th>
                      <th className="py-3 px-3">Template Content</th>
                      <th className="py-3 px-3">DLT / Meta ID</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3.5 text-right rounded-r-xl">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {templates.map((tpl) => (
                      <tr key={tpl.id} className="hover:bg-amber-50/20 transition-colors">
                        <td className="py-3 px-3.5 max-w-xs">
                          <div className="font-bold text-slate-900 text-xs">{tpl.name}</div>
                          <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-0.5">
                            {getChannelIcon(tpl.channel)}
                            <span>{tpl.channel}</span>
                            <span>•</span>
                            <span>{tpl.language}</span>
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                            {tpl.category}
                          </span>
                        </td>
                        <td className="py-3 px-3 max-w-sm">
                          <p className="text-[11px] text-slate-600 line-clamp-2 font-mono">
                            {tpl.content}
                          </p>
                        </td>
                        <td className="py-3 px-3 font-mono text-[10px] text-slate-400 whitespace-nowrap">
                          {tpl.dltTemplateId}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-extrabold border ${getStatusBadge(
                              tpl.status
                            )}`}
                          >
                            {tpl.status}
                          </span>
                        </td>
                        <td className="py-3 px-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => handleUseTemplate(tpl)}
                              className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 font-bold text-[10px] border border-amber-200 hover:bg-amber-100"
                            >
                              Use in Composer
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 5: DELIVERY & ENGAGEMENT ── */}
        {activeTab === 'delivery' && (
          <div className="space-y-4">
            {/* Channel Breakdown Bars — real per-NotificationChannel counts
                from fetchChannelDeliveryStats(), admin-broadcast deliveries only. */}
            <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
              <h3 className="font-extrabold text-slate-900 text-xs sm:text-sm mb-3">
                Channel Delivery Performance Breakdown
              </h3>
              {isChannelStatsLoading || !channelDeliveryStats ? (
                <div className="py-6 text-center text-xs text-slate-400">Loading real channel delivery counts…</div>
              ) : channelDeliveryStats.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">No admin broadcast deliveries have been recorded yet.</div>
              ) : (
                <div className="space-y-3">
                  {channelDeliveryStats.map((ch) => (
                    <div key={ch.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-slate-800">{ch.label}</span>
                        <span className="text-slate-500">
                          {ch.count.toLocaleString()} sent • {ch.percentage}% volume •{' '}
                          <strong className="text-amber-700">{ch.rate} success</strong>
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div className={`h-full ${ch.color}`} style={{ width: `${ch.percentage}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Top Performing Communications — no per-notification
                  engagement API exists (no CTA click-tracking model in the
                  schema), so this cannot be honestly computed. Rather than
                  fabricate read/click rates, show the real gap. */}
              <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
                <h3 className="font-extrabold text-slate-900 text-xs sm:text-sm mb-3">
                  Top-Performing Communications (Highest Engagement)
                </h3>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-[11px] text-slate-500">
                  Per-broadcast engagement ranking is not available — the backend records delivery status per recipient but not click-through events, so there is no real "top performing" ranking to show.
                </div>
              </div>

              {/* Failed Delivery Queue & Root Causes — real errorMessage
                  values from failed NotificationDelivery rows, grouped
                  client-side (up to the 100 most recent failures). */}
              <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
                <h3 className="font-extrabold text-slate-900 text-xs sm:text-sm mb-3">
                  Failed Delivery Queue &amp; Root Causes
                </h3>
                {isFailureBreakdownLoading || !failureBreakdown ? (
                  <div className="py-6 text-center text-xs text-slate-400">Loading real failure records…</div>
                ) : failureBreakdown.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-400">No failed deliveries recorded — nothing to show.</div>
                ) : (
                  <div className="space-y-2.5">
                    {failureBreakdown.map((fail) => (
                      <div
                        key={fail.reason}
                        className="p-2.5 rounded-xl bg-rose-50/40 border border-rose-100 flex items-center justify-between text-xs"
                      >
                        <div className="font-bold text-rose-950">{fail.reason}</div>
                        <div className="text-right whitespace-nowrap">
                          <span className="font-black text-rose-700">{fail.count} events</span>
                          <div className="text-[10px] text-rose-500 font-semibold">{fail.percentage}% of sample</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 6: PREFERENCES ── */}
        {activeTab === 'preferences' && (
          <div className="space-y-4">
            {/* Global Channels Toggle */}
            <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-3">
              <h3 className="font-extrabold text-slate-900 text-xs sm:text-sm">
                Global Channel Gateways &amp; Delivery Pipelines
              </h3>
              <div className="space-y-3">
                {preferences.globalChannels.map((ch) => (
                  <div
                    key={ch.id}
                    className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-100"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-xs">{ch.name}</span>
                        {ch.isCritical && (
                          <span className="text-[9px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-1.5 py-0.2 rounded">
                            Critical Gateway
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">{ch.description}</p>
                    </div>

                    <button
                      onClick={() => handleToggleChannelPref(ch.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                        ch.enabled
                          ? 'bg-emerald-600 text-white shadow-2xs'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {ch.enabled ? 'Enabled' : 'Disabled'}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Quiet Hours Policy */}
            <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-slate-900 text-xs sm:text-sm">
                    Platform Quiet Hours Policy
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Suppresses promotional notifications during night hours to comply with TRAI &amp; WhatsApp policies.
                  </p>
                </div>
                <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800 border border-emerald-200">
                  Active (09:00 PM – 08:00 AM IST)
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                <div>
                  <span className="text-slate-400 font-bold block">Start Time</span>
                  <span className="font-extrabold text-slate-900">{preferences.quietHours.startTime}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block">End Time</span>
                  <span className="font-extrabold text-slate-900">{preferences.quietHours.endTime}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block">Emergency Bypass</span>
                  <span className="font-extrabold text-emerald-700">Enabled (Critical Clinical Triage)</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── MODAL 1: NOTIFICATION DETAIL DRAWER ── */}
        {isDetailDrawerOpen && selectedNotification && (
          <div className="fixed inset-0 z-50 flex items-center justify-end bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
            <div className="relative w-full max-w-xl h-full bg-white shadow-2xl flex flex-col text-xs overflow-hidden animate-in slide-in-from-right duration-200">
              {/* Header */}
              <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-[#D97706]">
                    <Bell className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-sm">
                      {selectedNotification.name}
                    </h3>
                    <span className="font-mono text-[10px] text-slate-400">
                      {selectedNotification.id}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setIsDetailDrawerOpen(false)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Scrollable Body */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                {/* Status & Delivery Metrics */}
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-slate-700">Delivery Summary:</span>
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-extrabold border ${getStatusBadge(
                        selectedNotification.status
                      )}`}
                    >
                      {selectedNotification.status}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-2 text-center">
                    <div className="p-2 rounded-lg bg-white border border-slate-100">
                      <div className="text-[10px] text-slate-400 font-bold">Sent</div>
                      <div className="font-black text-slate-900 text-xs">
                        {selectedNotification.deliverySummary.sent.toLocaleString()}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-white border border-slate-100">
                      <div className="text-[10px] text-slate-400 font-bold">Delivered</div>
                      <div className="font-black text-emerald-700 text-xs">
                        {selectedNotification.deliverySummary.delivered.toLocaleString()}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-white border border-slate-100">
                      <div className="text-[10px] text-slate-400 font-bold">Read</div>
                      <div className="font-black text-blue-700 text-xs">
                        {selectedNotification.deliverySummary.read.toLocaleString()}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-white border border-slate-100">
                      <div className="text-[10px] text-slate-400 font-bold">Failed</div>
                      <div className="font-black text-rose-700 text-xs">
                        {selectedNotification.deliverySummary.failed}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Content Details */}
                <div className="space-y-2">
                  <div className="font-bold text-slate-800">Message Content</div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                    <div className="font-bold text-slate-900 text-xs">
                      {selectedNotification.title}
                    </div>
                    <p className="text-slate-600 leading-relaxed font-sans">
                      {selectedNotification.body}
                    </p>
                    {selectedNotification.ctaLabel && (
                      <div className="pt-2">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#D97706]">
                          <span>CTA: {selectedNotification.ctaLabel}</span>
                          <span className="text-slate-400 font-mono">({selectedNotification.ctaUrl})</span>
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Transmission Timeline */}
                <div className="space-y-2">
                  <div className="font-bold text-slate-800">Audit &amp; Dispatch Timeline</div>
                  <div className="space-y-2 relative before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-100">
                    {selectedNotification.timeline.map((ev, idx) => (
                      <div key={idx} className="relative pl-7">
                        <span className="absolute left-2 top-1.5 h-2 w-2 rounded-full bg-[#D97706]" />
                        <div className="font-bold text-slate-800 text-xs">{ev.event}</div>
                        <div className="text-[10px] text-slate-400">
                          {ev.time} • by {ev.actor}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-2">
                <button
                  onClick={() => setIsDetailDrawerOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-900 font-bold text-white shadow-xs"
                >
                  Close Drawer
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── MODAL 2: PREVIEW MODAL ── */}
        {previewNotification && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-150">
            <div className="relative w-full max-w-sm rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden text-xs">
              <div className="flex items-center justify-between p-3.5 bg-slate-900 text-white">
                <div className="flex items-center gap-2">
                  <span className="flex h-2 w-2 rounded-full bg-amber-400" />
                  <span className="font-bold">Device Notification Simulator</span>
                </div>
                <button
                  onClick={() => setPreviewNotification(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-6 bg-slate-100">
                {/* Simulated Push Card */}
                <div className="p-3.5 rounded-2xl bg-white shadow-lg border border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[#D97706] text-white text-[10px] font-black">
                        Z
                      </span>
                      <span className="font-bold text-slate-900 text-[11px]">ZOHEACA HEALTH</span>
                    </div>
                    <span className="text-[10px] text-slate-400">Just now</span>
                  </div>
                  <div className="font-bold text-slate-900 text-xs">
                    {previewNotification.title}
                  </div>
                  <p className="text-slate-600 text-[11px] leading-snug">
                    {previewNotification.body.replace(/\{\{.*?\}\}/g, 'John Doe')}
                  </p>
                </div>
              </div>

              <div className="p-3 border-t border-slate-100 bg-white flex justify-end">
                <button
                  onClick={() => setPreviewNotification(null)}
                  className="px-4 py-1.5 rounded-xl bg-[#D97706] text-white font-bold"
                >
                  Done Previewing
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── MODAL 3: RESCHEDULE MODAL ── */}
        {isRescheduleModalOpen && reschedulingItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl border border-slate-200 text-xs space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-slate-900 text-sm">Reschedule Notification</h3>
                <button
                  onClick={() => setIsRescheduleModalOpen(false)}
                  className="p-1 rounded text-slate-400 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">New Date</label>
                <input
                  type="date"
                  value={newScheduleDate}
                  onChange={(e) => setNewScheduleDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 p-2 text-xs"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">New Time (IST)</label>
                <input
                  type="time"
                  value={newScheduleTime}
                  onChange={(e) => setNewScheduleTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 p-2 text-xs"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  onClick={() => setIsRescheduleModalOpen(false)}
                  className="px-3.5 py-1.5 rounded-xl border border-slate-200 font-bold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveReschedule}
                  className="px-4 py-1.5 rounded-xl bg-[#D97706] font-bold text-white shadow-xs"
                >
                  Save Schedule
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── MODAL 4: TEMPLATE FORM MODAL ── */}
        {isTemplateModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl border border-slate-200 text-xs space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-slate-900 text-sm">
                  {editingTemplate ? 'Edit Template' : 'Create Notification Template'}
                </h3>
                <button
                  onClick={() => setIsTemplateModalOpen(false)}
                  className="p-1 rounded text-slate-400 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Template Name *</label>
                <input
                  type="text"
                  value={templateForm.name}
                  onChange={(e) => setTemplateForm({ ...templateForm, name: e.target.value })}
                  placeholder="e.g. Appointment Confirmation HSM"
                  className="w-full rounded-xl border border-slate-200 p-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Channel</label>
                  <select
                    value={templateForm.channel}
                    onChange={(e) => setTemplateForm({ ...templateForm, channel: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2 text-xs"
                  >
                    <option value="WhatsApp">WhatsApp Business</option>
                    <option value="In-App">In-App Push</option>
                    <option value="SMS">Transactional SMS</option>
                    <option value="Email">Email</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Category</label>
                  <select
                    value={templateForm.category}
                    onChange={(e) => setTemplateForm({ ...templateForm, category: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2 text-xs"
                  >
                    <option value="Transactional">Transactional</option>
                    <option value="Clinical">Clinical</option>
                    <option value="Security">Security</option>
                    <option value="Marketing">Marketing</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Template Message Content *</label>
                <textarea
                  rows={4}
                  value={templateForm.content}
                  onChange={(e) => setTemplateForm({ ...templateForm, content: e.target.value })}
                  placeholder="Hello {{1}}, your consultation with Dr. {{2}} is confirmed..."
                  className="w-full rounded-xl border border-slate-200 p-2 text-xs font-mono"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  onClick={() => setIsTemplateModalOpen(false)}
                  className="px-3.5 py-1.5 rounded-xl border border-slate-200 font-bold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveTemplate}
                  className="px-4 py-1.5 rounded-xl bg-[#D97706] font-bold text-white shadow-xs"
                >
                  Save Template
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── MODAL 5: CONFIRMATION DIALOG ── */}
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
                  className={`px-4 py-2 rounded-xl font-bold text-white shadow-xs ${
                    confirmDialog.tone === 'primary'
                      ? 'bg-[#D97706] hover:bg-[#B45309]'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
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
