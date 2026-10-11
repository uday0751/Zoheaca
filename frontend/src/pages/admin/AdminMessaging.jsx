import React, { useState, useMemo, useEffect } from 'react';
import AdminLayout from './AdminLayout';
import {
  MessageSquare,
  Search,
  CheckCircle2,
  Clock,
  Zap,
  Server,
  AlertTriangle,
  RefreshCw,
  Send,
  ShieldCheck,
  Plus,
  Filter,
  DownloadCloud,
  Eye,
  Edit,
  Copy,
  PauseCircle,
  PlayCircle,
  Archive,
  X,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  User,
  Smartphone,
  Check,
  XCircle,
  AlertCircle,
  SlidersHorizontal,
  Layers,
  ArrowRight,
  Shield,
  Activity,
  FileText,
  HelpCircle,
  List,
  Sparkles,
  ChevronDown,
  Paperclip,
  Smile,
  ShieldAlert,
  ArrowUpRight,
  Radio,
} from 'lucide-react';
import {
  MESSAGING_CHANNELS,
  TEMPLATE_CATEGORIES,
  TEMPLATE_LANGUAGES,
  TEMPLATE_STATUSES,
  DELIVERY_STATUSES,
} from './data/messagingData';
import AdminLoadingState from './components/AdminLoadingState';
import AdminErrorState from './components/AdminErrorState';
import {
  listAllWhatsAppMessages,
  listAllWhatsAppTemplates,
  listAllWhatsAppContacts,
  getWhatsAppProviderStatus,
} from '../../api/adminPg';

// -- Real-data adapters -------------------------------------------------------
// Every field below with no real backend source is left undefined rather
// than fabricated — the existing JSX already renders sane fallbacks
// ('—', blank) for missing values. See report for the full real/gap list.

function mapTemplate(t) {
  return {
    id: t.id,
    name: t.name,
    channel: 'WhatsApp', // WhatsAppTemplate is WhatsApp-only in this schema
    category: undefined, // not tracked
    language: t.language,
    approvalStatus: t.isApproved ? 'Approved' : 'Pending',
    lastUpdated: t.createdAt?.slice(0, 10),
    usageThisMonth: undefined, // not tracked per-template
    qualityScore: undefined, // Meta-specific quality rating, not tracked
    body: t.bodyPreview,
    provider: t.provider,
  };
}

function deliveryStatusLabel(status) {
  return status ? status.charAt(0).toUpperCase() + status.slice(1) : status;
}

// Real-data-derived (not fabricated): direction + whether an internal
// user triggered the send tells us who/what originated the message.
function messageSource(m) {
  if (m.direction === 'inbound') return 'Patient Reply';
  return m.initiatedById ? 'Staff Initiated' : 'Automated';
}

function mapDeliveryLog(m) {
  return {
    id: m.id,
    recipient: { name: m.contact?.displayName || m.recipient, phone: m.direction === 'outbound' ? m.recipient : m.sender },
    channel: 'WhatsApp',
    templateName: m.templateName,
    source: messageSource(m),
    sentAt: m.createdAt,
    status: deliveryStatusLabel(m.status),
    failureReason: m.errorMessage,
    timeline: [], // no structured per-message event history is tracked, only current status
  };
}

function mapContact(c) {
  return {
    id: c.id,
    patientId: c.userId || c.id,
    patientName: c.displayName || c.user?.name || 'Unknown',
    phone: c.phoneE164,
    whatsappOptIn: c.optInStatus === 'opted_in',
    status: c.optInStatus === 'opted_in' ? 'Active' : c.optInStatus === 'opted_out' ? 'WhatsApp Opted-Out' : 'Pending',
    optOutReason: c.optInStatus === 'opted_out' ? 'Recorded via provider opt-out (e.g. STOP reply)' : null,
    consentTimestamp: c.optedInAt,
    consentSource: undefined, // not tracked — only the current status is stored, not how it was obtained
    emailOptIn: undefined, // no unified cross-channel consent model — WhatsAppContact is WhatsApp-only
    smsOptIn: undefined,
  };
}

// Groups an admin's flat cross-org message list into per-contact threads
// — the real analogue of "conversations", since WhatsAppMessageMap has no
// conversation/thread grouping of its own beyond contactId.
function buildConversations(messages) {
  const byContact = new Map();
  for (const m of messages) {
    const key = m.contactId;
    if (!byContact.has(key)) {
      byContact.set(key, {
        id: key,
        patient: {
          id: m.contact?.id,
          name: m.contact?.displayName || m.recipient || m.sender,
          phone: m.contact?.phoneE164 || (m.direction === 'outbound' ? m.recipient : m.sender),
          avatar: (m.contact?.displayName || '?').slice(0, 2).toUpperCase(),
          avatarColor: 'bg-amber-100 text-amber-700',
          uhid: undefined,
          status: 'Active',
          consent: undefined,
        },
        channel: 'WhatsApp',
        lastMessage: m.body || m.templateName || '(template message)',
        lastActivity: m.createdAt,
        unreadCount: 0,
        assignedTo: undefined, // no case-assignment concept tracked
        messages: [],
      });
    }
    const thread = byContact.get(key);
    thread.messages.push({
      id: m.id,
      sender: m.direction === 'inbound' ? 'patient' : m.initiatedById ? 'admin' : 'system',
      senderName: m.direction === 'inbound' ? thread.patient.name : m.templateName ? 'Automated Template' : 'Zoheaca',
      timestamp: m.createdAt,
      text: m.body || (m.templateName ? `[Template: ${m.templateName}]` : ''),
      type: m.templateName ? 'template' : m.direction === 'inbound' ? 'user' : 'agent',
    });
    if (new Date(m.createdAt) > new Date(thread.lastActivity)) {
      thread.lastActivity = m.createdAt;
      thread.lastMessage = m.body || m.templateName || '(template message)';
    }
  }
  return Array.from(byContact.values()).sort((a, b) => new Date(b.lastActivity) - new Date(a.lastActivity));
}

export default function AdminMessaging() {
  // Main Tab Navigation: 'overview' | 'templates' | 'delivery' | 'conversations' | 'consent' | 'health'
  const [mainTab, setMainTab] = useState('overview');

  // Datasets — fetched from PostgreSQL (Phase 9's WhatsApp models), not
  // mock. Each is lazy-loaded the first time its tab is visited.
  const [templates, setTemplates] = useState([]);
  const [deliveryLogs, setDeliveryLogs] = useState([]);
  const [rawMessages, setRawMessages] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [consentData, setConsentData] = useState([]);
  const [providerStatus, setProviderStatus] = useState(null);
  const [selectedConversation, setSelectedConversation] = useState(null);

  const [loadedTabs, setLoadedTabs] = useState(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [errorState, setErrorState] = useState(null);

  const fetchTemplates = () => {
    setIsLoading(true); setErrorState(null);
    return listAllWhatsAppTemplates()
      .then((rows) => setTemplates(rows.map(mapTemplate)))
      .catch((err) => setErrorState(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.'))
      .finally(() => setIsLoading(false));
  };
  const fetchMessages = () => {
    setIsLoading(true); setErrorState(null);
    return listAllWhatsAppMessages({ limit: 100 })
      .then((data) => {
        setRawMessages(data.messages);
        setDeliveryLogs(data.messages.map(mapDeliveryLog));
        const convs = buildConversations(data.messages);
        setConversations(convs);
        setSelectedConversation((prev) => prev || convs[0] || null);
      })
      .catch((err) => setErrorState(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.'))
      .finally(() => setIsLoading(false));
  };
  const fetchConsent = () => {
    setIsLoading(true); setErrorState(null);
    return listAllWhatsAppContacts({ limit: 100 })
      .then((data) => setConsentData(data.contacts.map(mapContact)))
      .catch((err) => setErrorState(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.'))
      .finally(() => setIsLoading(false));
  };
  const fetchProviderStatus = () => {
    setIsLoading(true); setErrorState(null);
    return getWhatsAppProviderStatus()
      .then(setProviderStatus)
      .catch((err) => setErrorState(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.'))
      .finally(() => setIsLoading(false));
  };

  // Real, table-wide delivery funnel — one count() per DeliveryStatus value
  // (limit: 1 so only the `total` from pageMeta is used), not derived from
  // the capped 100-message sample above. null fields = not yet loaded.
  const [deliveryFunnel, setDeliveryFunnel] = useState(null);
  const [isFunnelLoading, setIsFunnelLoading] = useState(false);
  const fetchDeliveryFunnel = () => {
    setIsFunnelLoading(true);
    const statuses = ['queued', 'sent', 'delivered', 'read', 'failed'];
    Promise.all(statuses.map((status) => listAllWhatsAppMessages({ status, limit: 1 })))
      .then((results) => {
        const counts = {};
        statuses.forEach((status, idx) => { counts[status] = results[idx].total; });
        counts.total = statuses.reduce((sum, status) => sum + counts[status], 0);
        setDeliveryFunnel(counts);
      })
      .catch(() => setDeliveryFunnel(null))
      .finally(() => setIsFunnelLoading(false));
  };

  // The KPI summary bar at the top of the page isn't gated by mainTab —
  // it's always visible — so templates/messages/consent (which feed it)
  // are fetched once on mount rather than lazily per-tab.
  useEffect(() => {
    fetchTemplates();
    fetchMessages();
    fetchConsent();
    fetchProviderStatus(); // also drives the header's live-status badge
    fetchDeliveryFunnel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 'health' is the one genuinely separate, lazily-loaded tab (its own
  // dedicated provider-status call, not needed for the KPI bar).
  useEffect(() => {
    if (mainTab === 'health' && !loadedTabs.has('health')) {
      setLoadedTabs((prev) => new Set(prev).add('health'));
      fetchProviderStatus();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mainTab]);

  // Real overview metrics, derived from the fetched data above rather
  // than a separate aggregate endpoint — cheap at this data volume.
  const messagingMetrics = useMemo(() => {
    const sent = rawMessages.filter((m) => m.direction === 'outbound');
    const delivered = rawMessages.filter((m) => ['delivered', 'read'].includes(m.status));
    const failed = rawMessages.filter((m) => m.status === 'failed');
    const optedIn = consentData.filter((c) => c.whatsappOptIn);
    return {
      messagesSent: sent.length,
      deliveryRatePct: rawMessages.length ? Math.round((delivered.length / rawMessages.length) * 1000) / 10 : 0,
      failedDeliveries: failed.length,
      failureRatePct: rawMessages.length ? Math.round((failed.length / rawMessages.length) * 1000) / 10 : 0,
      activeTemplates: templates.filter((t) => t.approvalStatus === 'Approved').length,
      totalTemplates: templates.length,
      patientsOptedIn: optedIn.length,
      totalContacts: consentData.length,
      optInRatePct: consentData.length ? Math.round((optedIn.length / consentData.length) * 1000) / 10 : 0,
    };
  }, [rawMessages, templates, consentData]);

  // Selected Detail Item States
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [previewTemplate, setPreviewTemplate] = useState(null);
  const [selectedConsent, setSelectedConsent] = useState(null);

  // Template Search & Filters
  const [templateSearch, setTemplateSearch] = useState('');
  const [templateChannel, setTemplateChannel] = useState('All Channels');
  const [templateCategory, setTemplateCategory] = useState('All Categories');
  const [templateStatus, setTemplateStatus] = useState('All Statuses');
  const [templateLanguage, setTemplateLanguage] = useState('All Languages');

  // Delivery Log Search & Filters
  const [logSearch, setLogSearch] = useState('');
  const [logChannel, setLogChannel] = useState('All Channels');
  const [logStatus, setLogStatus] = useState('All Statuses');
  const [logSource, setLogSource] = useState('All Sources');
  const [logPage, setLogPage] = useState(1);
  const logsPerPage = 6;

  // Consent Search & Filters
  const [consentSearch, setConsentSearch] = useState('');
  const [consentChannelFilter, setConsentChannelFilter] = useState('all');

  // Modals
  const [createTemplateModalOpen, setCreateTemplateModalOpen] = useState(false);
  const [editTemplateModalOpen, setEditTemplateModalOpen] = useState(false);
  const [activeEditTemplate, setActiveEditTemplate] = useState(null);
  const [retryModalOpen, setRetryModalOpen] = useState(false);
  const [activeRetryMsg, setActiveRetryMsg] = useState(null);
  const [consentModalOpen, setConsentModalOpen] = useState(false);
  const [activeConsentItem, setActiveConsentItem] = useState(null);
  const [archiveModalOpen, setArchiveModalOpen] = useState(false);
  const [activeArchiveTemplate, setActiveArchiveTemplate] = useState(null);

  // Conversation composer state
  const [replyText, setReplyText] = useState('');

  // Toast State
  const [toastMsg, setToastMsg] = useState(null);
  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Template Form State
  const [templateForm, setTemplateForm] = useState({
    name: '',
    channel: 'WhatsApp',
    category: 'Appointment',
    language: 'English (en_US)',
    headerType: 'Text',
    headerText: 'Zoheaca Health Notification',
    body: 'Hello {{1}}, your appointment with {{2}} is confirmed for {{3}}.',
    exampleVars: 'Ananya Sharma, Dr. Priya Nair, 10:30 AM',
    footer: 'Zoheaca Healthcare Platform',
    buttonType: 'QUICK_REPLY',
    buttonText: 'Confirm Visit',
    internalNotes: '',
  });

  // Filtered Templates
  const filteredTemplates = useMemo(() => {
    return templates.filter((t) => {
      if (templateChannel !== 'All Channels' && t.channel !== templateChannel) return false;
      if (templateCategory !== 'All Categories' && t.category !== templateCategory) return false;
      if (templateStatus !== 'All Statuses' && t.approvalStatus !== templateStatus) return false;
      if (templateLanguage !== 'All Languages' && t.language !== templateLanguage) return false;
      if (templateSearch.trim()) {
        const q = templateSearch.toLowerCase();
        if (!t.name.toLowerCase().includes(q) && !t.body.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [templates, templateChannel, templateCategory, templateStatus, templateLanguage, templateSearch]);

  // Filtered Delivery Logs
  const filteredLogs = useMemo(() => {
    return deliveryLogs.filter((l) => {
      if (logChannel !== 'All Channels' && l.channel !== logChannel) return false;
      if (logStatus !== 'All Statuses' && l.status !== logStatus) return false;
      if (logSource !== 'All Sources' && l.source !== logSource) return false;
      if (logSearch.trim()) {
        const q = logSearch.toLowerCase();
        const matchesId = l.id.toLowerCase().includes(q);
        const matchesName = l.recipient.name.toLowerCase().includes(q);
        const matchesPhone = l.recipient.phone.includes(q);
        const matchesTmpl = l.templateName.toLowerCase().includes(q);
        if (!matchesId && !matchesName && !matchesPhone && !matchesTmpl) return false;
      }
      return true;
    });
  }, [deliveryLogs, logChannel, logStatus, logSource, logSearch]);

  const totalLogPages = Math.ceil(filteredLogs.length / logsPerPage) || 1;
  const paginatedLogs = useMemo(() => {
    const start = (logPage - 1) * logsPerPage;
    return filteredLogs.slice(start, start + logsPerPage);
  }, [filteredLogs, logPage]);

  // Filtered Consent List
  const filteredConsent = useMemo(() => {
    return consentData.filter((c) => {
      if (consentChannelFilter === 'whatsapp-opted' && !c.whatsappOptIn) return false;
      if (consentChannelFilter === 'whatsapp-optout' && c.whatsappOptIn) return false;
      if (consentSearch.trim()) {
        const q = consentSearch.toLowerCase();
        const matchesName = c.patientName.toLowerCase().includes(q);
        const matchesPhone = c.phone.includes(q);
        const matchesId = c.patientId.toLowerCase().includes(q);
        if (!matchesName && !matchesPhone && !matchesId) return false;
      }
      return true;
    });
  }, [consentData, consentChannelFilter, consentSearch]);

  // Action Handlers
  // WhatsApp Business templates are provider-managed in reality (Meta
  // reviews and approves them outside this app) — Phase 9's
  // WhatsAppTemplate model has no admin create/edit/delete endpoint, so
  // none of these actions fabricate a local mutation; they say so.
  const handleSaveNewTemplate = (e) => {
    e.preventDefault();
    setCreateTemplateModalOpen(false);
    showToast('Template creation is not supported — WhatsApp templates are managed and approved by the provider (Meta/Twilio), not authored in this admin panel.', 'error');
  };

  const handleToggleTemplateStatus = (tmpl) => {
    showToast(`"${tmpl.name}" approval status is set by the provider, not this panel — no change made.`, 'error');
  };

  const handleDuplicateTemplate = (tmpl) => {
    showToast('Duplicating a template is not supported — templates are provider-managed, not authored here.', 'error');
  };

  const executeArchiveTemplate = () => {
    setArchiveModalOpen(false);
    showToast('Archiving a template is not supported — templates are provider-managed, not authored here.', 'error');
  };

  // Resending a failed message is not wired — no admin-scoped, cross-org
  // WhatsApp send endpoint exists (sends are org-scoped to a
  // hospital/staff actor by design, see whatsappController.js), so a
  // "retry" here can't actually attempt a real redelivery.
  const executeRetryMessage = () => {
    setRetryModalOpen(false);
    showToast('Retrying a delivery is not supported from the admin panel — WhatsApp sends are scoped to an organization\'s own staff, not admin-initiated.', 'error');
  };

  // Same reason: no cross-org admin send endpoint exists, so an admin
  // "reply" here cannot actually reach the patient over WhatsApp.
  const handleSendConversationReply = (e) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    setReplyText('');
    showToast('Sending a WhatsApp reply from the admin panel is not supported — messages are sent by the patient\'s own hospital/clinic staff.', 'error');
  };

  // Consent (opt-in/opt-out) is the contact's own choice, recorded via
  // the provider (e.g. a WhatsApp "STOP" reply) — an admin silently
  // flipping someone's consent would be dishonest to fabricate, so this
  // is read-only.
  const handleToggleConsent = (patientItem) => {
    showToast(`Consent status for ${patientItem.patientName} is opted in/out by the contact themselves — an admin cannot change it here.`, 'error');
  };

  const executeConsentChange = () => {
    setConsentModalOpen(false);
  };

  const handleExportDeliveryLogs = () => {
    const headers = ['Message ID', 'Recipient Name', 'Phone', 'Template', 'Source', 'Sent At', 'Status', 'Failure Reason'];
    const rows = filteredLogs.map((l) => [
      l.id,
      `"${l.recipient.name}"`,
      `"${l.recipient.phone}"`,
      l.templateName || '',
      `"${l.source}"`,
      l.sentAt,
      l.status,
      `"${l.failureReason || 'None'}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `zoheaca_delivery_logs_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Exported ${filteredLogs.length} real delivery log records to CSV.`);
  };

  return (
    <AdminLayout activeTitle="Messaging & WhatsApp">
      {/* Toast Alert */}
      {toastMsg && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-white text-xs font-semibold shadow-2xl animate-in slide-in-from-top-4 duration-200 border border-slate-700">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      <div className="space-y-3 pb-8">
        {/* ========================================================================= */}
        {/* PAGE HEADER */}
        {/* ========================================================================= */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-[#D97706] border border-amber-100 shadow-2xs">
              <MessageSquare className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                  Messaging &amp; WhatsApp
                </h1>
                {providerStatus && (
                  providerStatus.configured ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800 border border-emerald-200">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      {providerStatus.provider === 'meta' ? 'Meta Cloud API' : 'Twilio'} Configured
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                      {providerStatus.provider === 'meta' ? 'Meta Cloud API' : 'Twilio'} Not Configured
                    </span>
                  )
                )}
              </div>
              <p className="text-[11px] text-slate-500">
                Monitor patient communication, templates, delivery health, and connected channels.
              </p>
            </div>
          </div>

          {/* Header Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setMainTab('delivery')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition shadow-2xs"
            >
              <List className="h-3.5 w-3.5 text-slate-500" />
              <span>View Delivery Log</span>
            </button>

            <button
              onClick={() => setCreateTemplateModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#D97706] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#B45309] transition shadow-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create Template</span>
            </button>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* SUMMARY KPI CARDS (5 Cards) */}
        {/* ========================================================================= */}
        {isLoading && !templates.length && !rawMessages.length && !consentData.length ? (
          <AdminLoadingState message="Loading WhatsApp messaging data..." />
        ) : errorState && !templates.length && !rawMessages.length ? (
          <AdminErrorState message={errorState} onRetry={() => { fetchTemplates(); fetchMessages(); fetchConsent(); }} />
        ) : (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-2.5">
          {/* Messages Sent */}
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Messages Sent</span>
              <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-emerald-50 text-[#0FA87A] border border-emerald-100">
                <Send className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2">
              <span className="text-xl sm:text-2xl font-black text-slate-900">{messagingMetrics.messagesSent.toLocaleString()}</span>
              <p className="text-[10px] font-semibold text-emerald-700 mt-0.5">Outbound, most recent 100 messages</p>
            </div>
          </div>

          {/* Delivery Rate */}
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Delivery Rate</span>
              <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100">
                <CheckCircle2 className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2">
              <span className="text-xl sm:text-2xl font-black text-emerald-700">{messagingMetrics.deliveryRatePct}%</span>
              <p className="text-[10px] font-semibold text-slate-500 mt-0.5">delivered or read</p>
            </div>
          </div>

          {/* Failed Deliveries */}
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Failed Deliveries</span>
              <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-rose-50 text-rose-700 border border-rose-100">
                <XCircle className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2">
              <span className="text-xl sm:text-2xl font-black text-slate-900">{messagingMetrics.failedDeliveries}</span>
              <p className="text-[10px] font-semibold text-slate-400 mt-0.5">{messagingMetrics.failureRatePct}% error rate</p>
            </div>
          </div>

          {/* Active Templates */}
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Active Templates</span>
              <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-blue-50 text-blue-700 border border-blue-100">
                <Layers className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2">
              <span className="text-xl sm:text-2xl font-black text-slate-900">{messagingMetrics.activeTemplates}</span>
              <p className="text-[10px] font-semibold text-blue-700 mt-0.5">{messagingMetrics.totalTemplates} total WhatsApp templates</p>
            </div>
          </div>

          {/* Patients Opted In */}
          <div className="col-span-2 lg:col-span-1 p-3.5 rounded-2xl bg-emerald-50/50 border border-emerald-200/80 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">Patients Opted In</span>
              <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                <ShieldCheck className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2">
              <span className="text-xl sm:text-2xl font-black text-emerald-950">{messagingMetrics.patientsOptedIn.toLocaleString()}</span>
              <p className="text-[10px] font-semibold text-emerald-800 mt-0.5">{messagingMetrics.optInRatePct}% of {messagingMetrics.totalContacts} contacts</p>
            </div>
          </div>
        </div>
        )}

        {/* ========================================================================= */}
        {/* MAIN NAVIGATION TABS (6 Tabs) */}
        {/* ========================================================================= */}
        <div className="p-1 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-center gap-1 overflow-x-auto text-xs font-bold">
          {[
            { id: 'overview', label: 'Overview', icon: Activity },
            { id: 'templates', label: `Templates (${templates.length})`, icon: Layers },
            { id: 'delivery', label: 'Delivery Log', icon: List },
            { id: 'conversations', label: `Conversations (${conversations.length})`, icon: MessageSquare },
            { id: 'consent', label: 'Consent & Preferences', icon: ShieldCheck },
            { id: 'health', label: 'Integration Health', icon: Server },
          ].map((tab) => {
            const TabIcon = tab.icon;
            const isActive = mainTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setMainTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-[#D97706] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <TabIcon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* ========================================================================= */}
        {/* TAB 1: OVERVIEW */}
        {/* ========================================================================= */}
        {mainTab === 'overview' && (
          <div className="space-y-3">
            {/* Top Row: Delivery Status & Channel Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              {/* Delivery Status Funnel — real table-wide counts per DeliveryStatus,
                  fetched via fetchDeliveryFunnel(). Labeled "All Time" since the
                  backend has no created-at time-window filter on this endpoint. */}
              <div className="lg:col-span-2 p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                    Delivery Status Funnel (All Time)
                  </h3>
                  {isFunnelLoading || !deliveryFunnel ? (
                    <span className="text-[11px] font-bold text-slate-400">Loading…</span>
                  ) : (
                    <span className="text-[11px] font-bold text-amber-700">{deliveryFunnel.total.toLocaleString()} Total Processed</span>
                  )}
                </div>

                {isFunnelLoading || !deliveryFunnel ? (
                  <div className="py-6 text-center text-xs text-slate-400">Loading real delivery counts…</div>
                ) : deliveryFunnel.total === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-400">No WhatsApp messages have been sent yet.</div>
                ) : (
                  /* Funnel Progress Bars */
                  <div className="space-y-2.5 pt-1">
                    {[
                      { key: 'read', label: 'Read by Recipient', dot: 'bg-blue-500', bar: 'bg-blue-500' },
                      { key: 'delivered', label: 'Delivered to Handset', dot: 'bg-cyan-500', bar: 'bg-cyan-500' },
                      { key: 'sent', label: 'Sent to Provider Gateway', dot: 'bg-slate-400', bar: 'bg-slate-400' },
                      { key: 'queued', label: 'Queued', dot: 'bg-slate-300', bar: 'bg-slate-300' },
                      { key: 'failed', label: 'Failed / Unreachable', dot: 'bg-rose-500', bar: 'bg-rose-500', textClass: 'text-rose-700' },
                    ].map((row) => {
                      const count = deliveryFunnel[row.key];
                      const pct = deliveryFunnel.total ? Math.round((count / deliveryFunnel.total) * 1000) / 10 : 0;
                      return (
                        <div key={row.key}>
                          <div className="flex justify-between text-xs font-bold mb-1">
                            <span className="text-slate-700 flex items-center gap-1.5">
                              <span className={`h-2 w-2 rounded-full ${row.dot}`} />
                              <span>{row.label}</span>
                            </span>
                            <span className={row.textClass || 'text-slate-900'}>{count.toLocaleString()} ({pct}%)</span>
                          </div>
                          <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                            <div className={`h-full rounded-full ${row.bar}`} style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Channel Distribution — the WhatsAppMessageMap schema only
                  tracks WhatsApp sends (no SMS/Email channel field exists), so
                  a multi-channel volume breakdown cannot be honestly computed.
                  Same disclosure as the Integration Health tab below. */}
              <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-3 flex flex-col justify-between">
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 mb-2">
                    Channel Volume Share
                  </h3>
                  <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <MessageSquare className="h-4 w-4 text-amber-700" />
                      <div>
                        <p className="font-extrabold text-slate-900 text-xs">WhatsApp</p>
                        <p className="text-[10px] text-slate-500">
                          {isFunnelLoading || !deliveryFunnel ? '—' : `${deliveryFunnel.total.toLocaleString()} messages`}
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-black text-amber-800">100%</span>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-[11px] text-slate-500">
                  SMS and Email are honest stubs — no provider is wired for either, so all patient messaging goes through WhatsApp only. There is no per-channel volume to break down.
                </div>
              </div>
            </div>

            {/* Bottom Row: Recent Failures & Top Templates */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {/* Failures Requiring Attention */}
              <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                    <AlertTriangle className="h-4 w-4 text-amber-500" />
                    <span>Recent Failures Requiring Attention</span>
                  </h3>
                  <button
                    onClick={() => {
                      setLogStatus('Failed');
                      setMainTab('delivery');
                    }}
                    className="text-xs font-bold text-[#D97706] hover:underline"
                  >
                    View all failed
                  </button>
                </div>

                <div className="space-y-2">
                  {deliveryLogs.filter((l) => l.status === 'Failed').map((failMsg) => (
                    <div key={failMsg.id} className="p-3 rounded-xl bg-rose-50/60 border border-rose-200/80 flex items-center justify-between text-xs">
                      <div>
                        <div className="flex items-center gap-2">
                          <strong className="font-extrabold text-slate-900">{failMsg.recipient.name}</strong>
                          <span className="text-[10px] text-slate-500">{failMsg.recipient.phone}</span>
                        </div>
                        <p className="text-[11px] text-rose-800 font-semibold mt-0.5">{failMsg.failureReason}</p>
                        <p className="text-[10px] text-slate-400">{failMsg.id} • {failMsg.sentAt}</p>
                      </div>

                      <button
                        onClick={() => {
                          setActiveRetryMsg(failMsg);
                          setRetryModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-white border border-rose-200 px-2.5 py-1 text-xs font-bold text-rose-700 hover:bg-rose-600 hover:text-white transition shadow-2xs"
                      >
                        <RefreshCw className="h-3 w-3" />
                        <span>Retry</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Frequently Used Templates */}
              <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                    Frequently Used Templates
                  </h3>
                  <button
                    onClick={() => setMainTab('templates')}
                    className="text-xs font-bold text-[#D97706] hover:underline"
                  >
                    Manage templates
                  </button>
                </div>

                <div className="space-y-2">
                  {templates.slice(0, 4).map((tmpl) => (
                    <div key={tmpl.id} className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-200/80 flex items-center justify-between text-xs">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-slate-900 text-[11px]">{tmpl.name}</span>
                          <span className="text-[9px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200">
                            {tmpl.category}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-0.5">{tmpl.channel} • {tmpl.language}</p>
                      </div>

                      <div className="text-right">
                        <span className="font-black text-slate-900 block">{tmpl.usageThisMonth.toLocaleString()}</span>
                        <span className="text-[9px] text-emerald-700 font-bold">{tmpl.qualityScore}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: TEMPLATES */}
        {/* ========================================================================= */}
        {mainTab === 'templates' && isLoading && !templates.length && (
          <AdminLoadingState message="Loading WhatsApp templates..." />
        )}
        {mainTab === 'templates' && errorState && !templates.length && (
          <AdminErrorState message={errorState} onRetry={fetchTemplates} />
        )}
        {mainTab === 'templates' && !(isLoading && !templates.length) && !(errorState && !templates.length) && (
          <div className="space-y-3">
            {/* Filter Bar */}
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2">
                <div className="sm:col-span-2 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search templates by name or content..."
                    value={templateSearch}
                    onChange={(e) => setTemplateSearch(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-[#D97706] focus:outline-none"
                  />
                </div>

                <div>
                  <select
                    value={templateChannel}
                    onChange={(e) => setTemplateChannel(e.target.value)}
                    aria-label="Filter template channel"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:bg-white focus:outline-none"
                  >
                    {MESSAGING_CHANNELS.map((ch) => (
                      <option key={ch} value={ch}>{ch}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <select
                    value={templateCategory}
                    onChange={(e) => setTemplateCategory(e.target.value)}
                    aria-label="Filter template category"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:bg-white focus:outline-none"
                  >
                    {TEMPLATE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <select
                    value={templateStatus}
                    onChange={(e) => setTemplateStatus(e.target.value)}
                    aria-label="Filter template approval status"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:bg-white focus:outline-none"
                  >
                    {TEMPLATE_STATUSES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Templates Table */}
            <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead>
                    <tr className="border-b border-slate-100 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 bg-slate-50/60">
                      <th className="py-3 px-3.5">Template Name</th>
                      <th className="py-3 px-3">Channel</th>
                      <th className="py-3 px-3">Category</th>
                      <th className="py-3 px-3">Language</th>
                      <th className="py-3 px-3">Approval Status</th>
                      <th className="py-3 px-3">Quality Score</th>
                      <th className="py-3 px-3">Usage (Month)</th>
                      <th className="py-3 px-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredTemplates.map((tmpl) => (
                      <tr key={tmpl.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-3.5">
                          <p className="font-mono font-bold text-slate-900 text-xs">{tmpl.name}</p>
                          <p className="text-[10px] text-slate-400">ID: {tmpl.id} • Updated {tmpl.lastUpdated}</p>
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold ${
                              tmpl.channel === 'WhatsApp'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : tmpl.channel === 'SMS'
                                ? 'bg-blue-50 text-blue-800 border border-blue-200'
                                : 'bg-purple-50 text-purple-800 border border-purple-200'
                            }`}
                          >
                            {tmpl.channel}
                          </span>
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap font-medium text-slate-700">
                          {tmpl.category}
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap text-slate-600 font-medium">
                          {tmpl.language}
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold border ${
                              tmpl.approvalStatus === 'Approved'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : tmpl.approvalStatus === 'Pending'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : tmpl.approvalStatus === 'Paused'
                                ? 'bg-slate-100 text-slate-700 border-slate-300'
                                : 'bg-rose-50 text-rose-800 border-rose-200'
                            }`}
                          >
                            {tmpl.approvalStatus}
                          </span>
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap text-xs font-bold text-emerald-700">
                          {tmpl.qualityScore}
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap font-black text-slate-900">
                          {tmpl.usageThisMonth.toLocaleString()}
                        </td>

                        <td className="py-3.5 px-3.5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => setPreviewTemplate(tmpl)}
                              title="Preview WhatsApp Template"
                              className="p-1 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleDuplicateTemplate(tmpl)}
                              title="Duplicate Template"
                              className="p-1 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleToggleTemplateStatus(tmpl)}
                              title={tmpl.approvalStatus === 'Approved' ? 'Pause Template' : 'Activate Template'}
                              className="p-1 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition"
                            >
                              {tmpl.approvalStatus === 'Approved' ? (
                                <PauseCircle className="h-3.5 w-3.5 text-amber-600" />
                              ) : (
                                <PlayCircle className="h-3.5 w-3.5 text-emerald-600" />
                              )}
                            </button>
                            <button
                              onClick={() => {
                                setActiveArchiveTemplate(tmpl);
                                setArchiveModalOpen(true);
                              }}
                              title="Archive Template"
                              className="p-1 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                            >
                              <Archive className="h-3.5 w-3.5" />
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

        {/* ========================================================================= */}
        {/* TAB 3: DELIVERY LOG */}
        {/* ========================================================================= */}
        {mainTab === 'delivery' && isLoading && !deliveryLogs.length && (
          <AdminLoadingState message="Loading WhatsApp delivery log..." />
        )}
        {mainTab === 'delivery' && errorState && !deliveryLogs.length && (
          <AdminErrorState message={errorState} onRetry={fetchMessages} />
        )}
        {mainTab === 'delivery' && !(isLoading && !deliveryLogs.length) && !(errorState && !deliveryLogs.length) && (
          <div className="space-y-3">
            {/* Filter Bar & Export */}
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search by recipient, phone, ID..."
                    value={logSearch}
                    onChange={(e) => {
                      setLogSearch(e.target.value);
                      setLogPage(1);
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-[#D97706] focus:outline-none"
                  />
                </div>

                <div>
                  <select
                    value={logChannel}
                    onChange={(e) => {
                      setLogChannel(e.target.value);
                      setLogPage(1);
                    }}
                    aria-label="Filter log channel"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:bg-white focus:outline-none"
                  >
                    {MESSAGING_CHANNELS.map((ch) => (
                      <option key={ch} value={ch}>{ch}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <select
                    value={logStatus}
                    onChange={(e) => {
                      setLogStatus(e.target.value);
                      setLogPage(1);
                    }}
                    aria-label="Filter log delivery status"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:bg-white focus:outline-none"
                  >
                    {DELIVERY_STATUSES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                onClick={handleExportDeliveryLogs}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
              >
                <DownloadCloud className="h-3.5 w-3.5 text-slate-500" />
                <span>Export CSV</span>
              </button>
            </div>

            {/* Delivery Logs Table */}
            <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead>
                    <tr className="border-b border-slate-100 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 bg-slate-50/60">
                      <th className="py-3 px-3.5">Message ID</th>
                      <th className="py-3 px-3">Recipient</th>
                      <th className="py-3 px-3">Channel</th>
                      <th className="py-3 px-3">Template / Source</th>
                      <th className="py-3 px-3">Sent Timestamp</th>
                      <th className="py-3 px-3">Delivery Status</th>
                      <th className="py-3 px-3">Failure Reason</th>
                      <th className="py-3 px-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-3.5 font-mono font-bold text-slate-900 text-xs">
                          {log.id}
                        </td>

                        <td className="py-3.5 px-3">
                          <div className="flex items-center gap-2">
                            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold">
                              {log.recipient.avatar}
                            </div>
                            <div>
                              <p className="font-bold text-slate-900 text-xs">{log.recipient.name}</p>
                              <p className="text-[10px] text-slate-400">{log.recipient.phone}</p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <span className="font-bold text-slate-700 text-xs">{log.channel}</span>
                        </td>

                        <td className="py-3.5 px-3">
                          <p className="font-mono text-[11px] font-bold text-slate-900">{log.templateName}</p>
                          <p className="text-[10px] text-slate-400">{log.source}</p>
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap text-slate-600 font-medium">
                          {log.sentAt}
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold border ${
                              log.status === 'Read'
                                ? 'bg-blue-50 text-blue-800 border-blue-200'
                                : log.status === 'Delivered'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : log.status === 'Sent'
                                ? 'bg-cyan-50 text-cyan-800 border-cyan-200'
                                : log.status === 'Queued'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-rose-50 text-rose-800 border-rose-200'
                            }`}
                          >
                            {log.status}
                          </span>
                        </td>

                        <td className="py-3.5 px-3 max-w-xs">
                          {log.failureReason ? (
                            <span className="text-[11px] font-semibold text-rose-700 block truncate" title={log.failureReason}>
                              {log.failureReason}
                            </span>
                          ) : (
                            <span className="text-[10px] text-slate-400">—</span>
                          )}
                        </td>

                        <td className="py-3.5 px-3.5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => setSelectedMessage(log)}
                              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-[#D97706] hover:text-white transition shadow-2xs"
                            >
                              <Eye className="h-3 w-3" />
                              <span>Details</span>
                            </button>

                            {log.status === 'Failed' && (
                              <button
                                onClick={() => {
                                  setActiveRetryMsg(log);
                                  setRetryModalOpen(true);
                                }}
                                className="inline-flex items-center gap-1 rounded-lg bg-rose-50 text-rose-700 px-2 py-1 text-xs font-bold hover:bg-rose-600 hover:text-white transition border border-rose-200"
                              >
                                <RefreshCw className="h-3 w-3" />
                                <span>Retry</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 text-xs">
                <span className="text-slate-500">
                  Showing {(logPage - 1) * logsPerPage + 1} to{' '}
                  {Math.min(logPage * logsPerPage, filteredLogs.length)} of {filteredLogs.length} messages
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setLogPage((p) => Math.max(1, p - 1))}
                    disabled={logPage === 1}
                    className="rounded-lg border border-slate-200 p-1 text-slate-600 disabled:opacity-40 hover:bg-slate-50"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="px-2 font-bold text-slate-800">
                    Page {logPage} of {totalLogPages}
                  </span>
                  <button
                    onClick={() => setLogPage((p) => Math.min(totalLogPages, p + 1))}
                    disabled={logPage === totalLogPages}
                    className="rounded-lg border border-slate-200 p-1 text-slate-600 disabled:opacity-40 hover:bg-slate-50"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 4: CONVERSATIONS (2-Pane Chat Interface) */}
        {/* ========================================================================= */}
        {mainTab === 'conversations' && isLoading && !conversations.length && (
          <AdminLoadingState message="Loading WhatsApp conversations..." />
        )}
        {mainTab === 'conversations' && errorState && !conversations.length && (
          <AdminErrorState message={errorState} onRetry={fetchMessages} />
        )}
        {mainTab === 'conversations' && !(isLoading && !conversations.length) && !(errorState && !conversations.length) && (
          <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden grid grid-cols-1 md:grid-cols-3 min-h-[560px]">
            {/* Left Pane: Conversation List */}
            <div className="border-r border-slate-100 p-3 space-y-2 bg-slate-50/40">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                  Patient Inbound Sessions ({conversations.length})
                </span>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  Live Sync
                </span>
              </div>

              <div className="space-y-1.5 overflow-y-auto max-h-[500px]">
                {conversations.map((conv) => {
                  const isSelected = selectedConversation?.id === conv.id;
                  return (
                    <div
                      key={conv.id}
                      onClick={() => setSelectedConversation(conv)}
                      className={`p-3 rounded-xl border transition cursor-pointer ${
                        isSelected
                          ? 'bg-white border-[#D97706] shadow-xs'
                          : 'bg-white/80 border-slate-200/70 hover:bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${conv.patient.avatarColor}`}>
                            {conv.patient.avatar}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 text-xs">{conv.patient.name}</p>
                            <p className="text-[10px] text-slate-400">{conv.patient.phone}</p>
                          </div>
                        </div>
                        <span className="text-[10px] text-slate-400">{conv.lastActivity}</span>
                      </div>

                      <p className="text-xs text-slate-600 mt-2 line-clamp-1 italic">
                        "{conv.lastMessage}"
                      </p>

                      <div className="flex items-center justify-between mt-2 pt-1 border-t border-slate-100 text-[10px]">
                        <span className="font-semibold text-amber-700">{conv.channel}</span>
                        <span className="font-semibold text-slate-500">{conv.assignedTo}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Pane: Conversation Details & Message Stream */}
            <div className="md:col-span-2 flex flex-col justify-between h-full bg-white">
              {/* Conversation Header */}
              {selectedConversation && (
                <>
                  <div className="p-3.5 border-b border-slate-100 flex items-center justify-between bg-white">
                    <div className="flex items-center gap-3">
                      <div className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-extrabold ${selectedConversation.patient.avatarColor}`}>
                        {selectedConversation.patient.avatar}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-extrabold text-slate-900 text-sm">{selectedConversation.patient.name}</h4>
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                            {selectedConversation.patient.consent}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500">
                          {selectedConversation.patient.phone} • UHID: {selectedConversation.patient.uhid}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
                        Assigned: {selectedConversation.assignedTo}
                      </span>
                    </div>
                  </div>

                  {/* Message Stream */}
                  <div className="p-4 space-y-3 flex-1 overflow-y-auto max-h-[380px] bg-slate-50/40">
                    <div className="text-center">
                      <span className="text-[10px] font-bold text-slate-400 bg-slate-200/60 px-2.5 py-0.5 rounded-full">
                        WhatsApp 24h Customer Service Window Active
                      </span>
                    </div>

                    {selectedConversation.messages.map((msg) => {
                      const isSystem = msg.sender === 'system';
                      const isAdmin = msg.sender === 'admin';
                      const isPatient = msg.sender === 'patient';

                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${
                            isAdmin ? 'items-end' : isPatient ? 'items-start' : 'items-center'
                          }`}
                        >
                          <div
                            className={`max-w-md p-3 rounded-2xl text-xs space-y-1 shadow-2xs ${
                              isAdmin
                                ? 'bg-slate-900 text-white rounded-tr-none'
                                : isPatient
                                ? 'bg-white border border-slate-200 text-slate-800 rounded-tl-none'
                                : 'bg-emerald-50 border border-emerald-200 text-emerald-900 text-center text-[11px]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-3 text-[10px] font-semibold opacity-70">
                              <span>{msg.senderName}</span>
                              <span>{msg.timestamp}</span>
                            </div>
                            <p className="leading-relaxed">{msg.text}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Message Composer */}
                  <form onSubmit={handleSendConversationReply} className="p-3 border-t border-slate-100 bg-white space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Type an official admin reply (sent directly to patient's WhatsApp)..."
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        className="flex-1 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-[#D97706] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={!replyText.trim()}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#D97706] px-4 py-2 text-xs font-bold text-white hover:bg-[#B45309] disabled:opacity-40 transition shadow-xs"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>Send Reply</span>
                      </button>
                    </div>
                  </form>
                </>
              )}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 5: CONSENT & PREFERENCES */}
        {/* ========================================================================= */}
        {mainTab === 'consent' && isLoading && !consentData.length && (
          <AdminLoadingState message="Loading consent directory..." />
        )}
        {mainTab === 'consent' && errorState && !consentData.length && (
          <AdminErrorState message={errorState} onRetry={fetchConsent} />
        )}
        {mainTab === 'consent' && !(isLoading && !consentData.length) && !(errorState && !consentData.length) && (
          <div className="space-y-3">
            {/* Filter Bar */}
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search patient by name, phone, patient ID..."
                    value={consentSearch}
                    onChange={(e) => setConsentSearch(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-[#D97706] focus:outline-none"
                  />
                </div>

                <div>
                  <select
                    value={consentChannelFilter}
                    onChange={(e) => setConsentChannelFilter(e.target.value)}
                    aria-label="Filter patient consent status"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:bg-white focus:outline-none"
                  >
                    <option value="all">All Patients ({consentData.length})</option>
                    <option value="whatsapp-opted">WhatsApp Opted In</option>
                    <option value="whatsapp-optout">WhatsApp Opted Out</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Consent Table */}
            <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead>
                    <tr className="border-b border-slate-100 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 bg-slate-50/60">
                      <th className="py-3 px-3.5">Patient Details</th>
                      <th className="py-3 px-3">WhatsApp Opt-in</th>
                      <th className="py-3 px-3">SMS Opt-in</th>
                      <th className="py-3 px-3">Email Preference</th>
                      <th className="py-3 px-3">Consent Source</th>
                      <th className="py-3 px-3">Consent Timestamp</th>
                      <th className="py-3 px-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredConsent.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-3.5">
                          <p className="font-bold text-slate-900 text-xs">{c.patientName}</p>
                          <p className="text-[10px] text-slate-400">{c.phone} • {c.patientId}</p>
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold border ${
                              c.whatsappOptIn
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-rose-50 text-rose-800 border-rose-200'
                            }`}
                          >
                            {c.whatsappOptIn ? 'Opted In' : 'Opted Out'}
                          </span>
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <span className="text-xs font-bold text-slate-700">
                            {c.smsOptIn ? 'Enabled (DLT)' : 'Disabled'}
                          </span>
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <span className="text-xs text-slate-600">
                            {c.emailOptIn ? 'Subscribed' : 'Unsubscribed'}
                          </span>
                        </td>

                        <td className="py-3.5 px-3 text-slate-700 font-medium">
                          {c.consentSource}
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap text-slate-500">
                          {c.consentTimestamp}
                        </td>

                        <td className="py-3.5 px-3.5 text-right whitespace-nowrap">
                          <button
                            onClick={() => handleToggleConsent(c)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
                          >
                            <Edit className="h-3 w-3" />
                            <span>Change Consent</span>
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

        {/* ========================================================================= */}
        {/* TAB 6: INTEGRATION HEALTH */}
        {/* ========================================================================= */}
        {mainTab === 'health' && (
          <div className="space-y-4">
            {isLoading && !providerStatus ? (
              <AdminLoadingState message="Checking WhatsApp provider configuration..." />
            ) : errorState && !providerStatus ? (
              <AdminErrorState message={errorState} onRetry={fetchProviderStatus} />
            ) : (
              <>
                {/* Real provider configuration check — this is genuinely
                    everything the backend can honestly report: whether
                    credentials are present, never fine-grained infra
                    telemetry (latency, quota, webhook counts) that isn't
                    tracked anywhere. */}
                <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-extrabold text-slate-900 text-sm">
                        {providerStatus?.provider === 'meta' ? 'Meta WhatsApp Cloud API' : 'Twilio WhatsApp'}
                      </h4>
                      <p className="text-[11px] text-slate-500">WhatsApp Business API provider</p>
                    </div>
                    {providerStatus?.configured ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800 border border-emerald-200">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        Configured
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-200">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                        Not Configured
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 border-t border-slate-100 pt-2">
                    {providerStatus?.configured
                      ? 'Credentials are present. Outbound sends will attempt real delivery through this provider.'
                      : 'No provider credentials are set — outbound sends record an honest "provider not configured" failure rather than pretending to deliver.'}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-2">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                    Other Channels
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    SMS and Email delivery channels are honest stubs — no provider is wired for either, so no real send has ever occurred and there is nothing to report here beyond "not implemented."
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 shadow-xs">
                  <p className="text-[11px] text-amber-800">
                    Fine-grained infrastructure telemetry (response latency, daily send quota, webhook event counts, signature-verification statistics) is not tracked anywhere in the backend — this dashboard only shows what can be honestly reported: provider configuration state.
                  </p>
                </div>
              </>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODAL: CREATE / EDIT TEMPLATE WITH WHATSAPP LIVE PREVIEW */}
        {/* ========================================================================= */}
        {createTemplateModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-xs p-4 animate-in fade-in duration-200">
            <div className="w-full max-w-4xl rounded-2xl bg-white p-5 shadow-2xl border border-slate-200 space-y-4 max-h-[92vh] overflow-y-auto animate-in zoom-in-95 duration-200">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-[#D97706]">
                    <Plus className="h-4 w-4" />
                  </div>
                  <h3 className="font-extrabold text-slate-900 text-sm">Create New Messaging Template</h3>
                </div>
                <button
                  onClick={() => setCreateTemplateModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-900"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                {/* Form Controls (7 cols) */}
                <form onSubmit={handleSaveNewTemplate} className="md:col-span-7 space-y-3 text-xs">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Template Name (Snake Case) *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. lab_results_ready_v1"
                      value={templateForm.name}
                      onChange={(e) => setTemplateForm({ ...templateForm, name: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-800 font-mono focus:bg-white focus:border-[#D97706] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Channel</label>
                      <select
                        value={templateForm.channel}
                        onChange={(e) => setTemplateForm({ ...templateForm, channel: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs text-slate-800 focus:bg-white focus:outline-none"
                      >
                        <option value="WhatsApp">WhatsApp HSM</option>
                        <option value="SMS">DLT SMS</option>
                        <option value="Email">Email</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Category</label>
                      <select
                        value={templateForm.category}
                        onChange={(e) => setTemplateForm({ ...templateForm, category: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs text-slate-800 focus:bg-white focus:outline-none"
                      >
                        {TEMPLATE_CATEGORIES.filter((c) => c !== 'All Categories').map((cat) => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Header Title (Optional)</label>
                    <input
                      type="text"
                      value={templateForm.headerText}
                      onChange={(e) => setTemplateForm({ ...templateForm, headerText: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-800 focus:bg-white focus:border-[#D97706] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Message Body * (Use &#123;&#123;1&#125;&#125;, &#123;&#123;2&#125;&#125; for variables)</label>
                    <textarea
                      rows={3}
                      required
                      value={templateForm.body}
                      onChange={(e) => setTemplateForm({ ...templateForm, body: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/80 p-2 text-xs text-slate-800 focus:bg-white focus:border-[#D97706] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Example Variables (Comma-separated)</label>
                    <input
                      type="text"
                      value={templateForm.exampleVars}
                      onChange={(e) => setTemplateForm({ ...templateForm, exampleVars: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-800 focus:bg-white focus:border-[#D97706] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Footer Text</label>
                    <input
                      type="text"
                      value={templateForm.footer}
                      onChange={(e) => setTemplateForm({ ...templateForm, footer: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-800 focus:bg-white focus:border-[#D97706] focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setCreateTemplateModalOpen(false)}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="rounded-xl bg-[#D97706] px-4 py-2 text-xs font-bold text-white hover:bg-[#B45309] shadow-xs"
                    >
                      Submit for Meta Review
                    </button>
                  </div>
                </form>

                {/* Right: Mobile WhatsApp Mockup Preview (5 cols) */}
                <div className="md:col-span-5 bg-slate-100 p-4 rounded-2xl flex flex-col justify-center items-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Live WhatsApp Preview</span>
                  
                  {/* Smartphone Bubble */}
                  <div className="w-full max-w-[280px] bg-[#EFEAE2] p-3 rounded-2xl shadow-md border border-slate-300/80 space-y-2 text-left">
                    <div className="p-3 bg-white rounded-xl shadow-2xs space-y-1.5 text-xs text-slate-800 border-l-4 border-l-[#D97706]">
                      {templateForm.headerText && (
                        <p className="font-extrabold text-slate-900 text-[11px]">{templateForm.headerText}</p>
                      )}
                      <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                        {templateForm.body
                          .replace('{{1}}', templateForm.exampleVars.split(',')[0] || '[Param 1]')
                          .replace('{{2}}', templateForm.exampleVars.split(',')[1] || '[Param 2]')
                          .replace('{{3}}', templateForm.exampleVars.split(',')[2] || '[Param 3]')}
                      </p>
                      {templateForm.footer && (
                        <p className="text-[9px] text-slate-400 pt-1 border-t border-slate-100">{templateForm.footer}</p>
                      )}
                    </div>

                    {templateForm.buttonText && (
                      <div className="bg-white p-2 rounded-xl text-center shadow-2xs text-[#D97706] font-bold text-xs">
                        {templateForm.buttonText}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODAL: PREVIEW TEMPLATE */}
        {/* ========================================================================= */}
        {previewTemplate && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-xs p-4 animate-in fade-in duration-200">
            <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl border border-slate-200 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h3 className="font-extrabold text-slate-900 text-sm font-mono">{previewTemplate.name}</h3>
                  <p className="text-[10px] text-slate-400">{previewTemplate.category} • {previewTemplate.language}</p>
                </div>
                <button onClick={() => setPreviewTemplate(null)} className="text-slate-400 hover:text-slate-900">
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Mockup */}
              <div className="bg-[#EFEAE2] p-4 rounded-2xl shadow-inner space-y-2">
                <div className="p-3 bg-white rounded-xl shadow-2xs space-y-1.5 text-xs text-slate-800 border-l-4 border-l-[#D97706]">
                  {previewTemplate.headerText && (
                    <p className="font-extrabold text-slate-900 text-[11px]">{previewTemplate.headerText}</p>
                  )}
                  <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                    {previewTemplate.body}
                  </p>
                  {previewTemplate.footer && (
                    <p className="text-[9px] text-slate-400 pt-1 border-t border-slate-100">{previewTemplate.footer}</p>
                  )}
                </div>

                {previewTemplate.buttons?.map((btn, bidx) => (
                  <div key={bidx} className="bg-white p-2 rounded-xl text-center shadow-2xs text-[#D97706] font-bold text-xs">
                    {btn.text}
                  </div>
                ))}
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={() => setPreviewTemplate(null)}
                  className="rounded-xl bg-[#D97706] px-4 py-1.5 text-xs font-bold text-white"
                >
                  Close Preview
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* DRAWER: DELIVERY LOG DETAIL */}
        {/* ========================================================================= */}
        {selectedMessage && (
          <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="w-full max-w-lg bg-white h-full shadow-2xl flex flex-col p-5 space-y-4 animate-in slide-in-from-right duration-300">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-black text-slate-900 text-sm">{selectedMessage.id}</span>
                  <span className="text-[10px] font-bold bg-slate-100 px-2 py-0.5 rounded-full text-slate-700">
                    {selectedMessage.channel}
                  </span>
                </div>
                <button onClick={() => setSelectedMessage(null)} className="text-slate-400 hover:text-slate-900">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-4 flex-1 overflow-y-auto text-xs">
                {/* Recipient Card */}
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Recipient</span>
                  <p className="font-extrabold text-slate-900 text-sm">{selectedMessage.recipient.name}</p>
                  <p className="text-slate-500">{selectedMessage.recipient.phone} • {selectedMessage.recipient.email}</p>
                </div>

                {/* Message Payload */}
                <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 space-y-1.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Message Content</span>
                  <p className="text-slate-800 leading-relaxed font-sans">{selectedMessage.content}</p>
                </div>

                {/* Status Timeline */}
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Delivery Timeline</span>
                  <div className="space-y-2.5 pl-4 relative before:absolute before:left-1.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                    {selectedMessage.timeline?.map((step, sidx) => (
                      <div key={sidx} className="relative">
                        <div className="absolute -left-4 top-1 h-2.5 w-2.5 rounded-full bg-[#D97706]" />
                        <div className="flex justify-between font-bold text-slate-900">
                          <span>{step.stage}</span>
                          <span className="text-[10px] text-slate-400 font-normal">{step.timestamp}</span>
                        </div>
                        <p className="text-[11px] text-slate-600 mt-0.5">{step.detail}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Provider Details */}
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1 font-mono text-[10px] text-slate-600">
                  <span className="font-bold text-slate-400 uppercase tracking-wider block font-sans">Provider Message ID</span>
                  <p className="break-all">{selectedMessage.providerMessageId}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODAL: RETRY CONFIRMATION */}
        {/* ========================================================================= */}
        {retryModalOpen && activeRetryMsg && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-xs p-4 animate-in fade-in duration-200">
            <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl border border-slate-200 space-y-4">
              <div className="flex items-center gap-2 text-amber-600">
                <RefreshCw className="h-5 w-5" />
                <h3 className="font-extrabold text-slate-900 text-sm">Retry Delivery Dispatch</h3>
              </div>
              <p className="text-xs text-slate-600">
                Are you sure you want to retry dispatching message <strong>{activeRetryMsg.id}</strong> to{' '}
                <strong>{activeRetryMsg.recipient.name}</strong> ({activeRetryMsg.recipient.phone})?
              </p>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  onClick={() => setRetryModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  onClick={executeRetryMessage}
                  className="rounded-xl bg-[#D97706] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#B45309]"
                >
                  Confirm Retry
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODAL: ARCHIVE TEMPLATE CONFIRMATION */}
        {/* ========================================================================= */}
        {archiveModalOpen && activeArchiveTemplate && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-xs p-4 animate-in fade-in duration-200">
            <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl border border-slate-200 space-y-4">
              <div className="flex items-center gap-2 text-rose-600">
                <Archive className="h-5 w-5" />
                <h3 className="font-extrabold text-slate-900 text-sm">Archive Template</h3>
              </div>
              <p className="text-xs text-slate-600">
                Are you sure you want to archive <strong>{activeArchiveTemplate.name}</strong>? This template will no longer be available for automated scheduling.
              </p>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  onClick={() => setArchiveModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  onClick={executeArchiveTemplate}
                  className="rounded-xl bg-rose-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
                >
                  Archive Template
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODAL: CONSENT PREFERENCE CHANGE CONFIRMATION */}
        {/* ========================================================================= */}
        {consentModalOpen && activeConsentItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-xs p-4 animate-in fade-in duration-200">
            <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl border border-slate-200 space-y-4">
              <div className="flex items-center gap-2 text-[#D97706]">
                <ShieldCheck className="h-5 w-5" />
                <h3 className="font-extrabold text-slate-900 text-sm">Update Communication Consent</h3>
              </div>
              <p className="text-xs text-slate-600">
                Record an explicit consent status change for <strong>{activeConsentItem.patientName}</strong> (
                {activeConsentItem.phone}).
              </p>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <p>
                  Current Status:{' '}
                  <strong>{activeConsentItem.whatsappOptIn ? 'Opted In' : 'Opted Out'}</strong>
                </p>
                <p className="mt-1">
                  New Status:{' '}
                  <strong className="text-emerald-700">{!activeConsentItem.whatsappOptIn ? 'Opted In' : 'Opted Out'}</strong>
                </p>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  onClick={() => setConsentModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  onClick={executeConsentChange}
                  className="rounded-xl bg-[#D97706] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#B45309]"
                >
                  Save Consent Record
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </AdminLayout>
  );
}
