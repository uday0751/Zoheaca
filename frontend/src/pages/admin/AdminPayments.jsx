import React, { useState, useEffect, useMemo } from 'react';
import AdminLayout from './AdminLayout';
import AdminLoadingState from './components/AdminLoadingState';
import AdminErrorState from './components/AdminErrorState';
import AdminEmptyState from './components/AdminEmptyState';
import {
  CreditCard,
  Search,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  TrendingUp,
  Download,
  Receipt,
  RotateCcw,
  ShieldCheck,
  Filter,
  DownloadCloud,
  Plus,
  Eye,
  Edit,
  X,
  User,
  Building2,
  FileText,
  AlertTriangle,
  XCircle,
  ChevronLeft,
  ChevronRight,
  Shield,
  Send,
  Calendar,
  Layers,
  Activity,
  SlidersHorizontal,
  Check,
  MoreVertical,
  HelpCircle,
  ExternalLink,
  Lock,
  Unlock,
  RefreshCw,
  Zap,
  Server,
  DollarSign,
  AlertCircle,
  Percent,
} from 'lucide-react';
import {
  PAYMENT_STATUS_OPTIONS,
  PAYMENT_METHOD_OPTIONS,
  PAYOUT_STATUS_OPTIONS,
} from './data/paymentsData';
import { listAllPayments, getPaymentMetrics, refundPaymentAsAdmin, getPaymentEvents } from '../../api/adminPg';

// Maps a real Postgres Payment row into the shape this page's existing
// render code expects. Split-settlement math (platform take-rate, GST,
// gateway fee, net provider share), UTR/masked-account references, and
// a settlement timeline are NOT tracked anywhere in the schema — Payment
// only records the gross amount charged to the patient, not a fee split.
// Those fields are left undefined; the drawer below no longer renders
// the fabricated breakdown card, replaced with an honest note instead.
function mapPaymentToTxnRow(p) {
  const statusMap = { paid: 'Paid', created: 'Pending', pending: 'Pending', failed: 'Failed', refunded: 'Refunded' };
  return {
    id: p.id,
    dateTime: new Date(p.createdAt).toLocaleString(),
    appointmentId: p.invoice?.appointment?.id || '—',
    patient: {
      name: p.patient?.name || 'Unknown',
      phone: p.patient?.phone || '',
      email: p.patient?.email || '',
      avatar: (p.patient?.name || '?').slice(0, 2).toUpperCase(),
      avatarColor: 'bg-amber-100 text-amber-700',
    },
    doctor: { name: p.invoice?.appointment?.doctor?.name || 'Not linked to an appointment' },
    facility: { name: p.organization?.name || 'Not linked to a facility' },
    paymentMethod: p.provider,
    grossAmount: `₹${Number(p.amount).toLocaleString()}`,
    status: statusMap[p.status] || p.status,
    payoutStatus: 'Not tracked',
    utr: p.providerPaymentId || '—',
    gateway: p.provider,
    errorCode: p.errorCode,
    errorMessage: p.errorMessage,
    refundedByName: p.refundedBy?.name || null,
    raw: p,
  };
}

// A "refund" IS a Payment row with status='refunded' — there's no
// separate Refund resource, no distinct refunded-amount field (a full
// refund always returns the original charged amount), and no
// reason/requestedOn fields on Payment (the reason a refund was issued
// isn't tracked anywhere in the schema). Rather than fabricate those,
// this thin extension reuses the real transaction fields under the
// refund tab's field names and leaves the untracked ones honestly blank.
function mapPaymentToRefundRow(p) {
  const base = mapPaymentToTxnRow(p);
  return {
    ...base,
    originalTxnId: base.id,
    patient: base.patient,
    amount: base.grossAmount,
    refundType: 'Full Refund',
    reason: 'Not tracked by the PostgreSQL backend',
    requestedOn: new Date(p.updatedAt).toLocaleString(),
  };
}

export default function AdminPayments() {
  // Main Tab Navigation: 'transactions' | 'refunds' | 'payouts' | 'reconciliation' | 'health'
  const [mainTab, setMainTab] = useState('transactions');

  // Transactions — sourced from GET /admin/payments (PostgreSQL). Holds
  // only the current server-side page; filtering/sorting/pagination are
  // server-side, not client-memory.
  const [transactions, setTransactions] = useState([]);
  const [txnServerTotal, setTxnServerTotal] = useState(0);
  const [txnTotalPages, setTxnTotalPages] = useState(1);
  const [isTxnLoading, setIsTxnLoading] = useState(true);
  const [txnErrorState, setTxnErrorState] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [isMetricsLoading, setIsMetricsLoading] = useState(true);

  // Refunds are just Payment rows with status='refunded' — no separate
  // resource. Payouts/reconciliation/health have no backend model at
  // all (see the honest-empty-state tabs below).
  const [refunds, setRefunds] = useState([]);
  const [isRefundsLoading, setIsRefundsLoading] = useState(true);
  const [refundsErrorState, setRefundsErrorState] = useState(null);

  const [txnEvents, setTxnEvents] = useState([]);
  const [refundError, setRefundError] = useState(null);

  // Selected Detail Item States
  const [selectedTxn, setSelectedTxn] = useState(null);
  const [selectedRefund, setSelectedRefund] = useState(null);
  const [selectedPayout, setSelectedPayout] = useState(null);

  // Filter States: Transactions
  const [txnSearch, setTxnSearch] = useState('');
  const [txnStatus, setTxnStatus] = useState('All Statuses');
  const [txnMethod, setTxnMethod] = useState('All Methods');
  const [txnPayoutStatus, setTxnPayoutStatus] = useState('All Payout Statuses');
  const [txnPage, setTxnPage] = useState(1);
  const txnsPerPage = 7;
  const [selectedTxnIds, setSelectedTxnIds] = useState([]);

  // Filter States: Refunds
  const [refundSearch, setRefundSearch] = useState('');
  const [refundStatus, setRefundStatus] = useState('All Statuses');

  // Filter States: Payouts
  const [payoutSearch, setPayoutSearch] = useState('');
  const [payoutStatusFilter, setPayoutStatusFilter] = useState('All Payout Statuses');

  // Modals
  const [refundModalOpen, setRefundModalOpen] = useState(false);
  const [activeRefundTxn, setActiveRefundTxn] = useState(null);
  const [refundForm, setRefundForm] = useState({ amount: '', type: 'Full Refund', reason: 'Patient cancelled within policy', notes: '' });

  const [payoutHoldModalOpen, setPayoutHoldModalOpen] = useState(false);
  const [activeHoldPayout, setActiveHoldPayout] = useState(null);

  const [resolveIssueModalOpen, setResolveIssueModalOpen] = useState(false);
  const [activeIssue, setActiveIssue] = useState(null);
  const [issueResolutionForm, setIssueResolutionForm] = useState({ action: 'Force Reconcile', notes: '' });

  // Internal Note form
  const [newNoteText, setNewNoteText] = useState('');

  // Toast State
  const [toastMsg, setToastMsg] = useState(null);
  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Backend PAYMENT_STATUS values behind each UI status label. 'Authorized'
  // and 'Disputed' have no PostgreSQL equivalent (PaymentStatus is only
  // created/pending/paid/failed/refunded) — selecting them yields a
  // genuinely empty result rather than a fabricated match.
  const UI_STATUS_TO_BACKEND = { Paid: 'paid', Pending: 'pending', Failed: 'failed', Refunded: 'refunded' };

  const [debouncedTxnSearch, setDebouncedTxnSearch] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setDebouncedTxnSearch(txnSearch), 350);
    return () => clearTimeout(t);
  }, [txnSearch]);

  const fetchTransactions = async () => {
    setIsTxnLoading(true);
    setTxnErrorState(null);
    try {
      const params = { page: txnPage, limit: txnsPerPage };
      if (debouncedTxnSearch.trim()) params.search = debouncedTxnSearch.trim();
      if (txnStatus !== 'All Statuses') {
        const backendStatus = UI_STATUS_TO_BACKEND[txnStatus];
        if (!backendStatus) {
          // No backend status matches this UI-only label — show empty
          // rather than silently ignoring the filter.
          setTransactions([]);
          setTxnServerTotal(0);
          setTxnTotalPages(1);
          setIsTxnLoading(false);
          return;
        }
        params.status = backendStatus;
      }
      const data = await listAllPayments(params);
      setTransactions(data.payments.map(mapPaymentToTxnRow));
      setTxnServerTotal(data.total);
      setTxnTotalPages(data.totalPages);
    } catch (err) {
      setTxnErrorState(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
    } finally {
      setIsTxnLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedTxnSearch, txnStatus, txnPage]);

  useEffect(() => {
    setTxnPage(1);
  }, [debouncedTxnSearch, txnStatus]);

  useEffect(() => {
    getPaymentMetrics().then(setMetrics).catch(() => setMetrics(null)).finally(() => setIsMetricsLoading(false));
  }, []);

  // Refunds tab — a refunded payment IS just a Payment row with
  // status='refunded'; there's no separate Refund resource, and no
  // 'Under Review' pending-refund-request workflow state in the schema
  // (refunds are synchronous: request -> provider call -> immediately
  // paid/refunded/failed).
  const fetchRefunds = async () => {
    setIsRefundsLoading(true);
    setRefundsErrorState(null);
    try {
      const params = { status: 'refunded', limit: 100 };
      if (refundSearch.trim()) params.search = refundSearch.trim();
      const data = await listAllPayments(params);
      setRefunds(data.payments.map(mapPaymentToRefundRow));
    } catch (err) {
      setRefundsErrorState(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
    } finally {
      setIsRefundsLoading(false);
    }
  };

  useEffect(() => {
    if (mainTab === 'refunds') fetchRefunds();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mainTab, refundSearch, refundStatus]);

  // Lazy-load a transaction's real provider event history when its
  // detail drawer opens.
  useEffect(() => {
    if (!selectedTxn) {
      setTxnEvents([]);
      return;
    }
    getPaymentEvents(selectedTxn.id).then(setTxnEvents).catch(() => setTxnEvents([]));
  }, [selectedTxn]);

  // client-side alias — `transactions`/`refunds` already hold exactly the
  // current server-fetched set, no further filtering needed.
  // Payment method (UPI/Card/etc.) isn't tracked on Payment — only the
  // provider name ('razorpay') is. Selecting a specific method has no
  // real backend equivalent, so it honestly yields no rows rather than
  // guessing a match.
  const methodFilteredTransactions = txnMethod === 'All Methods' ? transactions : [];
  const filteredTransactions = methodFilteredTransactions;
  const paginatedTransactions = methodFilteredTransactions;
  const totalTxnPages = txnTotalPages;
  // 'Under Review'/'Rejected' refund statuses have no backend state — any
  // selection other than the default shows an honest empty list.
  const filteredRefunds = refundStatus === 'All Statuses' || refundStatus === 'Refunded' ? refunds : [];

  // Handlers
  const handleSelectAllTxns = (e) => {
    if (e.target.checked) {
      setSelectedTxnIds(paginatedTransactions.map((t) => t.id));
    } else {
      setSelectedTxnIds([]);
    }
  };

  const handleSelectOneTxn = (id) => {
    if (selectedTxnIds.includes(id)) {
      setSelectedTxnIds(selectedTxnIds.filter((item) => item !== id));
    } else {
      setSelectedTxnIds([...selectedTxnIds, id]);
    }
  };

  const handleExportTransactions = async () => {
    let listToExport = filteredTransactions;
    try {
      const params = { limit: 1000 };
      if (debouncedTxnSearch.trim()) params.search = debouncedTxnSearch.trim();
      if (txnStatus !== 'All Statuses' && UI_STATUS_TO_BACKEND[txnStatus]) params.status = UI_STATUS_TO_BACKEND[txnStatus];
      const data = await listAllPayments(params);
      listToExport = data.payments.map(mapPaymentToTxnRow);
    } catch {
      showToast('Export failed — could not reach the API.');
      return;
    }

    const headers = ['Transaction ID', 'Patient Name', 'Phone', 'Doctor', 'Facility', 'Date', 'Gross Amount', 'Provider', 'Status', 'Provider Payment Ref'];
    const rows = listToExport.map((t) => [
      t.id,
      `"${t.patient.name}"`,
      `"${t.patient.phone}"`,
      `"${t.doctor.name}"`,
      `"${t.facility.name}"`,
      `"${t.dateTime}"`,
      t.grossAmount,
      `"${t.paymentMethod}"`,
      t.status,
      t.utr,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `zoheaca_transactions_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Exported ${listToExport.length} transaction record(s) to CSV.`);
  };

  // Internal ledger notes have no backend field on Payment — honest gap,
  // no fabricated note thread.
  const handleAddTxnNote = () => {
    showToast('Internal finance notes are not yet tracked by the PostgreSQL backend — nothing was saved.');
    setNewNoteText('');
  };

  const handleOpenRefundModal = (txn) => {
    setActiveRefundTxn(txn);
    setRefundForm({
      amount: txn.grossAmount.replace('₹', '').replace(/,/g, ''),
      type: 'Full Refund',
      reason: 'Patient cancelled within policy',
      notes: '',
    });
    setRefundError(null);
    setRefundModalOpen(true);
  };

  const executeInitiateRefund = async () => {
    if (!activeRefundTxn) return;
    try {
      const amount = refundForm.type === 'Partial Refund' ? Number(refundForm.amount) : undefined;
      await refundPaymentAsAdmin(activeRefundTxn.id, amount);
      setRefundModalOpen(false);
      showToast(`Refund for ${activeRefundTxn.id} processed successfully.`);
      fetchTransactions();
      if (mainTab === 'refunds') fetchRefunds();
      setSelectedTxn(null);
    } catch (err) {
      // Real failure — e.g. the provider isn't configured in this
      // environment. Surfaced honestly, not worked around.
      setRefundError(err.response?.data?.message || 'Refund failed.');
    }
  };

  // No payout/settlement model exists in the PostgreSQL backend — honest
  // gap, no fabricated status toggle.
  const handleTogglePayoutHold = () => {
    showToast('Provider payout/settlement tracking is not yet implemented in the PostgreSQL backend.');
  };

  // No reconciliation-exception workflow exists in the PostgreSQL
  // backend (no discrepancy/mismatch model) — honest gap.
  const executeResolveIssue = () => {
    setResolveIssueModalOpen(false);
    showToast('Payment reconciliation tracking is not yet implemented in the PostgreSQL backend.');
  };

  // Status Badge Helper
  const getPaymentStatusBadge = (status) => {
    switch (status) {
      case 'Paid':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'Pending':
      case 'Authorized':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'Refunded':
      case 'Partially Refunded':
        return 'bg-rose-50 text-rose-800 border-rose-200';
      case 'Disputed':
        return 'bg-purple-50 text-purple-800 border-purple-200';
      case 'Failed':
        return 'bg-red-50 text-red-800 border-red-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <AdminLayout activeTitle="Payments & Transactions">
      {/* Toast Alert */}
      {toastMsg && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-white text-xs font-semibold shadow-2xl animate-in slide-in-from-top-4 duration-200 border border-slate-700">
          <CheckCircle2 className="h-4 w-4 text-[#D97706]" />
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
              <CreditCard className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                  Payments &amp; Transactions
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800 border border-emerald-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Escrow &amp; Payouts Live
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Monitor platform payments, refunds, payouts, and reconciliation activity.
              </p>
            </div>
          </div>

          {/* Header Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setMainTab('reconciliation')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition shadow-2xs"
            >
              <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
              <span>View Reconciliation</span>
            </button>

            <button
              onClick={handleExportTransactions}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#D97706] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#B45309] transition shadow-xs"
            >
              <DownloadCloud className="h-3.5 w-3.5" />
              <span>Export Transactions</span>
            </button>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* SUMMARY KPI CARDS — real, from GET /admin/payments/metrics.       */}
        {/* Payouts Due has no backend model (no platform-to-provider        */}
        {/* settlement concept exists) — shown as an honest "Not tracked".   */}
        {/* ========================================================================= */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {/* Gross Payment Volume */}
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Gross Volume (Paid)</span>
            <div className="mt-2">
              <span className="text-xl font-black text-slate-900">
                {isMetricsLoading || !metrics ? '—' : `₹${Number(metrics.byStatus.find((s) => s.status === 'paid')?.totalAmount || 0).toLocaleString()}`}
              </span>
              <p className="text-[10px] font-semibold text-slate-500 mt-0.5">All-time successful payments</p>
            </div>
          </div>

          {/* Successful Payments */}
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Successful</span>
            <div className="mt-2">
              <span className="text-xl font-black text-slate-900">
                {isMetricsLoading || !metrics ? '—' : metrics.byStatus.find((s) => s.status === 'paid')?.count || 0}
              </span>
              <p className="text-[10px] font-semibold text-slate-500 mt-0.5">{isMetricsLoading || !metrics ? '' : `${metrics.paidThisMonth.count} this month`}</p>
            </div>
          </div>

          {/* Pending Payments */}
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Pending / Created</span>
            <div className="mt-2">
              <span className="text-xl font-black text-amber-800">
                {isMetricsLoading || !metrics
                  ? '—'
                  : (metrics.byStatus.find((s) => s.status === 'pending')?.count || 0) + (metrics.byStatus.find((s) => s.status === 'created')?.count || 0)}
              </span>
              <p className="text-[10px] font-semibold text-amber-700 mt-0.5">
                {isMetricsLoading || !metrics
                  ? ''
                  : `₹${(Number(metrics.byStatus.find((s) => s.status === 'pending')?.totalAmount || 0) + Number(metrics.byStatus.find((s) => s.status === 'created')?.totalAmount || 0)).toLocaleString()}`}
              </p>
            </div>
          </div>

          {/* Refunds This Period */}
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Refunds</span>
            <div className="mt-2">
              <span className="text-xl font-black text-rose-800">{isMetricsLoading || !metrics ? '—' : metrics.refundedCount}</span>
              <p className="text-[10px] font-semibold text-rose-700 mt-0.5">
                {isMetricsLoading || !metrics ? '' : `₹${Number(metrics.byStatus.find((s) => s.status === 'refunded')?.totalAmount || 0).toLocaleString()} total`}
              </p>
            </div>
          </div>

          {/* Payouts Due — no backend model */}
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Payouts Due</span>
            <div className="mt-2">
              <span className="text-xl font-black text-slate-400">Not tracked</span>
              <p className="text-[10px] font-semibold text-slate-400 mt-0.5">No settlement model yet</p>
            </div>
          </div>

          {/* Needs Attention — failed payments */}
          <div className="p-3.5 rounded-2xl bg-amber-50/50 border border-amber-200/80 shadow-xs flex flex-col justify-between">
            <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">Needs Action</span>
            <div className="mt-2">
              <span className="text-xl font-black text-amber-950">
                {isMetricsLoading || !metrics ? '—' : metrics.byStatus.find((s) => s.status === 'failed')?.count || 0}
              </span>
              <p className="text-[10px] font-semibold text-amber-800 mt-0.5">Failed payments</p>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* MAIN NAVIGATION TABS (5 Tabs) */}
        {/* ========================================================================= */}
        <div className="p-1 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-center gap-1 overflow-x-auto text-xs font-bold">
          {[
            { id: 'transactions', label: `Transactions (${txnServerTotal})`, icon: CreditCard },
            { id: 'refunds', label: `Refunds (${refunds.length})`, icon: RotateCcw },
            { id: 'payouts', label: 'Provider Payouts', icon: Building2 },
            { id: 'reconciliation', label: 'Reconciliation', icon: ShieldCheck },
            { id: 'health', label: 'Payment Health', icon: Activity },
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
        {/* TAB 1: TRANSACTIONS */}
        {/* ========================================================================= */}
        {mainTab === 'transactions' && (
          <div className="space-y-3">
            {/* Toolbar & Filters */}
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
                <div className="relative sm:col-span-2">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search by TXN ID, appointment, patient, doctor, UTR..."
                    value={txnSearch}
                    onChange={(e) => {
                      setTxnSearch(e.target.value);
                      setTxnPage(1);
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-[#D97706] focus:outline-none"
                  />
                </div>

                <div>
                  <select
                    value={txnStatus}
                    onChange={(e) => {
                      setTxnStatus(e.target.value);
                      setTxnPage(1);
                    }}
                    aria-label="Filter transaction status"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:bg-white focus:outline-none"
                  >
                    {PAYMENT_STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <select
                    value={txnMethod}
                    onChange={(e) => {
                      setTxnMethod(e.target.value);
                      setTxnPage(1);
                    }}
                    aria-label="Filter payment method"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:bg-white focus:outline-none"
                  >
                    {PAYMENT_METHOD_OPTIONS.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Transactions Table */}
            <div className="hidden md:block rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead>
                    <tr className="border-b border-slate-100 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 bg-slate-50/60">
                      <th className="py-3 px-3.5 w-8">
                        <input
                          type="checkbox"
                          onChange={handleSelectAllTxns}
                          checked={paginatedTransactions.length > 0 && selectedTxnIds.length === paginatedTransactions.length}
                          aria-label="Select all transactions"
                          className="rounded text-[#D97706] focus:ring-[#D97706]"
                        />
                      </th>
                      <th className="py-3 px-3">Transaction ID &amp; Date</th>
                      <th className="py-3 px-3">Appointment</th>
                      <th className="py-3 px-3">Patient</th>
                      <th className="py-3 px-3">Beneficiary Facility</th>
                      <th className="py-3 px-3">Method</th>
                      <th className="py-3 px-3">Gross Amount</th>
                      <th className="py-3 px-3">Payment Status</th>
                      <th className="py-3 px-3">Payout</th>
                      <th className="py-3 px-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {isTxnLoading ? (
                      <tr><td colSpan={10} className="py-10"><AdminLoadingState message="Loading transactions..." /></td></tr>
                    ) : txnErrorState ? (
                      <tr><td colSpan={10} className="py-10"><AdminErrorState message={txnErrorState} onRetry={fetchTransactions} /></td></tr>
                    ) : paginatedTransactions.length === 0 ? (
                      <tr><td colSpan={10} className="py-10"><AdminEmptyState title="No transactions found" description="Try adjusting your search or status filter." /></td></tr>
                    ) : (
                    paginatedTransactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-3.5">
                          <input
                            type="checkbox"
                            checked={selectedTxnIds.includes(tx.id)}
                            onChange={() => handleSelectOneTxn(tx.id)}
                            aria-label={`Select transaction ${tx.id}`}
                            className="rounded text-[#D97706] focus:ring-[#D97706]"
                          />
                        </td>

                        <td className="py-3.5 px-3">
                          <p className="font-mono font-bold text-slate-900 text-xs">{tx.id}</p>
                          <p className="text-[10px] text-slate-400">{tx.dateTime}</p>
                        </td>

                        <td className="py-3.5 px-3 font-mono font-bold text-slate-700">
                          {tx.appointmentId}
                        </td>

                        <td className="py-3.5 px-3">
                          <div className="flex items-center gap-2">
                            <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold ${tx.patient.avatarColor}`}>
                              {tx.patient.avatar}
                            </div>
                            <div>
                              <p className="font-bold text-slate-900 text-xs">{tx.patient.name}</p>
                              <p className="text-[10px] text-slate-400">{tx.patient.phone}</p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 max-w-[160px]">
                          <p className="font-medium text-slate-800 text-xs truncate">{tx.facility.name}</p>
                          <p className="text-[10px] text-slate-400">{tx.doctor.name}</p>
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap text-slate-700">
                          {tx.paymentMethod}
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap font-black text-slate-900 text-xs">
                          {tx.grossAmount}
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold border ${getPaymentStatusBadge(tx.status)}`}>
                            {tx.status}
                          </span>
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <span className="text-[10px] font-bold text-slate-400">
                            {tx.payoutStatus}
                          </span>
                        </td>

                        <td className="py-3.5 px-3.5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => setSelectedTxn(tx)}
                              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-[#D97706] hover:text-white transition shadow-2xs"
                            >
                              <Eye className="h-3 w-3" />
                              <span>Details</span>
                            </button>

                            {tx.status === 'Paid' && (
                              <button
                                onClick={() => handleOpenRefundModal(tx)}
                                title="Initiate Refund"
                                className="p-1 rounded-lg text-rose-700 hover:bg-rose-50 transition"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 text-xs">
                <span className="text-slate-500">
                  Showing {txnServerTotal > 0 ? (txnPage - 1) * txnsPerPage + 1 : 0} to{' '}
                  {Math.min(txnPage * txnsPerPage, txnServerTotal)} of {txnServerTotal} transactions
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setTxnPage((p) => Math.max(1, p - 1))}
                    disabled={txnPage === 1}
                    className="rounded-lg border border-slate-200 p-1 text-slate-600 disabled:opacity-40 hover:bg-slate-50"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="px-2 font-bold text-slate-800">
                    Page {txnPage} of {totalTxnPages}
                  </span>
                  <button
                    onClick={() => setTxnPage((p) => Math.min(totalTxnPages, p + 1))}
                    disabled={txnPage === totalTxnPages}
                    className="rounded-lg border border-slate-200 p-1 text-slate-600 disabled:opacity-40 hover:bg-slate-50"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Mobile Cards View (md:hidden) */}
            <div className="md:hidden space-y-2.5">
              {isTxnLoading ? (
                <AdminLoadingState message="Loading transactions..." />
              ) : txnErrorState ? (
                <AdminErrorState message={txnErrorState} onRetry={fetchTransactions} />
              ) : paginatedTransactions.length === 0 ? (
                <AdminEmptyState title="No transactions found" description="Try adjusting your search or status filter." />
              ) : (
              paginatedTransactions.map((tx) => (
                <div
                  key={tx.id}
                  onClick={() => setSelectedTxn(tx)}
                  className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-3 cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-slate-900 text-xs">{tx.id}</span>
                    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold border ${getPaymentStatusBadge(tx.status)}`}>
                      {tx.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase">Patient</span>
                      <strong className="text-slate-900">{tx.patient.name}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase">Gross Fee</span>
                      <strong className="text-slate-900 text-sm font-black">{tx.grossAmount}</strong>
                    </div>
                  </div>

                  <div className="text-xs pt-2 border-t border-slate-100 flex items-center justify-between text-slate-600">
                    <span>{tx.facility.name}</span>
                    <span className="text-[10px] text-slate-400">{tx.dateTime}</span>
                  </div>
                </div>
              )))}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: REFUNDS */}
        {/* ========================================================================= */}
        {mainTab === 'refunds' && (
          <div className="space-y-3">
            {/* Filter Bar */}
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search refunds by ID, patient, transaction..."
                    value={refundSearch}
                    onChange={(e) => setRefundSearch(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <select
                    value={refundStatus}
                    onChange={(e) => setRefundStatus(e.target.value)}
                    aria-label="Filter refund status"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:bg-white focus:outline-none"
                  >
                    <option value="All Statuses">All Refund Statuses</option>
                    <option value="Refunded">Refunded</option>
                    <option value="Under Review">Under Review</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Refunds Table */}
            <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead>
                    <tr className="border-b border-slate-100 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 bg-slate-50/60">
                      <th className="py-3 px-3.5">Refund ID</th>
                      <th className="py-3 px-3">Original TXN</th>
                      <th className="py-3 px-3">Patient</th>
                      <th className="py-3 px-3">Refund Amount</th>
                      <th className="py-3 px-3">Reason</th>
                      <th className="py-3 px-3">Requested On</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {isRefundsLoading ? (
                      <tr><td colSpan={8} className="py-10"><AdminLoadingState message="Loading refunds..." /></td></tr>
                    ) : refundsErrorState ? (
                      <tr><td colSpan={8} className="py-10"><AdminErrorState message={refundsErrorState} onRetry={fetchRefunds} /></td></tr>
                    ) : filteredRefunds.length === 0 ? (
                      <tr><td colSpan={8} className="py-10"><AdminEmptyState title="No refunds found" description={refundStatus !== 'All Statuses' && refundStatus !== 'Refunded' ? 'This refund status has no backend equivalent — refunds are always synchronous (request, then immediately refunded or failed).' : 'No refunded payments match your filters.'} /></td></tr>
                    ) : (
                    filteredRefunds.map((rfd) => (
                      <tr key={rfd.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-3.5 font-mono font-bold text-slate-900 text-xs">
                          {rfd.id}
                        </td>

                        <td className="py-3.5 px-3 font-mono text-slate-700">
                          {rfd.originalTxnId}
                        </td>

                        <td className="py-3.5 px-3">
                          <p className="font-bold text-slate-900 text-xs">{rfd.patient.name}</p>
                          <p className="text-[10px] text-slate-400">{rfd.patient.phone}</p>
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <strong className="text-slate-900 text-xs block">{rfd.amount}</strong>
                          <span className="text-[9px] text-slate-400 font-bold">{rfd.refundType}</span>
                        </td>

                        <td className="py-3.5 px-3 max-w-xs text-slate-700 truncate" title={rfd.reason}>
                          {rfd.reason}
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap text-slate-500">
                          {rfd.requestedOn}
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold border ${
                              rfd.status === 'Refunded'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : rfd.status === 'Under Review'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-rose-50 text-rose-800 border-rose-200'
                            }`}
                          >
                            {rfd.status}
                          </span>
                        </td>

                        <td className="py-3.5 px-3.5 text-right whitespace-nowrap">
                          <button
                            onClick={() => setSelectedRefund(rfd)}
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-[#D97706] hover:text-white transition shadow-2xs"
                          >
                            <Eye className="h-3 w-3" />
                            <span>Details</span>
                          </button>
                        </td>
                      </tr>
                    )))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: PROVIDER PAYOUTS */}
        {/* ========================================================================= */}
        {mainTab === 'payouts' && (
          <div className="space-y-3">
            <AdminEmptyState
              icon={Building2}
              title="Provider payout tracking not yet implemented"
              description="The PostgreSQL backend records patient-to-platform payments only — there is no platform-to-provider settlement/payout model in the schema yet (no fee-split, batching, or bank-transfer tracking). This tab will connect once that capability is built."
            />
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 4: RECONCILIATION */}
        {/* ========================================================================= */}
        {mainTab === 'reconciliation' && (
          <div className="space-y-4">
            <AdminEmptyState
              icon={ShieldCheck}
              title="Reconciliation tracking not yet implemented"
              description="There is no discrepancy/mismatch-detection model in the PostgreSQL backend — Payment records the gross amount charged and the provider's own event history (see a transaction's detail drawer for the real webhook/verification event log), but nothing yet flags UTR mismatches, missing payout links, or disputes as distinct exceptions to work through."
            />
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 5: PAYMENT HEALTH */}
        {/* ========================================================================= */}
        {mainTab === 'health' && (
          <div className="space-y-4">
            <AdminEmptyState
              icon={Activity}
              title="Gateway health monitoring not yet implemented"
              description="There is no infrastructure-monitoring model in the PostgreSQL backend (gateway latency, uptime, webhook throughput). What IS real and verifiable: Razorpay webhook signatures are cryptographically verified on every inbound event (HMAC-SHA256 over the raw request body), and every payment's real provider event history is visible from its detail drawer in the Transactions tab."
            />
          </div>
        )}

        {/* ========================================================================= */}
        {/* SLIDE-OVER DRAWER: TRANSACTION DETAIL */}
        {/* ========================================================================= */}
        {selectedTxn && (
          <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="w-full max-w-xl bg-white h-full shadow-2xl flex flex-col p-5 space-y-4 animate-in slide-in-from-right duration-300 overflow-y-auto">
              {/* Header */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-black text-slate-900 text-base">{selectedTxn.id}</span>
                  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-extrabold border ${getPaymentStatusBadge(selectedTxn.status)}`}>
                    {selectedTxn.status}
                  </span>
                </div>
                <button onClick={() => setSelectedTxn(null)} className="text-slate-400 hover:text-slate-900">
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Patient & Facility Summary */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Patient</span>
                  <p className="font-extrabold text-slate-900">{selectedTxn.patient.name}</p>
                  <p className="text-slate-500">{selectedTxn.patient.phone}</p>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Beneficiary</span>
                  <p className="font-extrabold text-slate-900">{selectedTxn.facility.name}</p>
                  <p className="text-slate-500">{selectedTxn.doctor.name}</p>
                </div>
              </div>

              {/* Amount — no fee-split model exists in the backend (Payment
                  records only the gross amount charged to the patient),
                  so this shows the real amount without a fabricated
                  platform-fee/GST/gateway-fee breakdown. */}
              <div className="p-4 rounded-2xl bg-amber-50/40 border border-amber-100 space-y-2 text-xs">
                <span className="text-[10px] font-bold text-amber-900 uppercase tracking-wider block">Amount Charged</span>
                <div className="flex justify-between font-extrabold text-slate-900 text-lg pt-1">
                  <span>{selectedTxn.grossAmount}</span>
                </div>
                <p className="text-[10px] text-slate-500">
                  Platform fee/tax/gateway-fee split is not tracked by the PostgreSQL backend — only the gross charge is recorded.
                </p>
                {selectedTxn.refundedByName && (
                  <p className="text-[10px] text-rose-700 font-semibold pt-1 border-t border-amber-200">Refunded by {selectedTxn.refundedByName}</p>
                )}
                {selectedTxn.errorMessage && (
                  <p className="text-[10px] text-rose-700 font-semibold pt-1 border-t border-amber-200">Error: {selectedTxn.errorMessage}</p>
                )}
              </div>

              {/* Method & Provider Info */}
              <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 space-y-2 text-xs">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Payment Credentials &amp; Reference</span>
                <div className="space-y-1 text-slate-700">
                  <p>Provider: <strong>{selectedTxn.paymentMethod}</strong></p>
                  <p>Provider Payment Ref: <strong className="font-mono text-slate-900">{selectedTxn.utr}</strong></p>
                </div>
              </div>

              {/* Timeline — real Razorpay webhook/verification event
                  history for this payment (Phase 10), lazy-loaded. */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3 text-xs">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Provider Event History</span>
                {txnEvents.length === 0 ? (
                  <p className="text-[11px] text-slate-500">No provider events recorded for this payment yet.</p>
                ) : (
                  <div className="space-y-2 pl-4 relative before:absolute before:left-1.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                    {txnEvents.map((ev) => (
                      <div key={ev.id} className="relative">
                        <div className="absolute -left-4 top-1 h-2.5 w-2.5 rounded-full bg-[#D97706]" />
                        <div className="flex justify-between font-bold text-slate-900">
                          <span>{ev.eventType}</span>
                          <span className="text-[10px] text-slate-400 font-normal">{new Date(ev.createdAt).toLocaleString()}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Notes Feed — no internal-notes field exists on Payment;
                  the add-note control is kept but surfaces an honest gap
                  rather than fabricating a saved note. */}
              <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 space-y-2 text-xs">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Internal Ledger Notes</span>
                <p className="text-[11px] text-slate-500">Not yet tracked by the PostgreSQL backend.</p>

                <div className="flex items-center gap-1.5 pt-1">
                  <input
                    type="text"
                    placeholder="Add finance note..."
                    value={newNoteText}
                    onChange={(e) => setNewNoteText(e.target.value)}
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1 text-xs text-slate-800 focus:bg-white focus:outline-none"
                  />
                  <button
                    onClick={handleAddTxnNote}
                    disabled={!newNoteText.trim()}
                    className="px-3 py-1 rounded-xl bg-[#D97706] text-white text-xs font-bold disabled:opacity-40"
                  >
                    Save
                  </button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                {selectedTxn.status === 'Paid' && (
                  <button
                    onClick={() => handleOpenRefundModal(selectedTxn)}
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
                  >
                    Initiate Refund
                  </button>
                )}
                <button
                  onClick={() => showToast('Receipt/invoice PDF generation is not yet implemented in the PostgreSQL backend.')}
                  className="rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
                >
                  Download Receipt
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SLIDE-OVER DRAWER: PAYOUT DETAIL */}
        {/* ========================================================================= */}
        {selectedPayout && (
          <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="w-full max-w-lg bg-white h-full shadow-2xl flex flex-col p-5 space-y-4 animate-in slide-in-from-right duration-300">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-black text-slate-900 text-sm">{selectedPayout.id}</span>
                  <span className="text-[10px] font-bold bg-blue-50 text-blue-800 px-2 py-0.5 rounded-full border border-blue-200">
                    {selectedPayout.status}
                  </span>
                </div>
                <button onClick={() => setSelectedPayout(null)} className="text-slate-400 hover:text-slate-900">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-4 flex-1 overflow-y-auto text-xs">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Beneficiary Entity</span>
                  <p className="font-extrabold text-slate-900 text-sm">{selectedPayout.recipientName}</p>
                  <p className="text-slate-500 font-mono text-[11px]">{selectedPayout.bankAccountMasked}</p>
                  <p className="text-[10px] text-amber-700 font-semibold">{selectedPayout.beneficiaryName}</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 space-y-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Financial Calculation</span>
                  <div className="space-y-1 text-slate-700">
                    <div className="flex justify-between">
                      <span>Total Consultations ({selectedPayout.consultationsCount} visits)</span>
                      <strong>{selectedPayout.grossEarnings}</strong>
                    </div>
                    <div className="flex justify-between text-rose-700">
                      <span>Platform Take-Rate (10%)</span>
                      <span>{selectedPayout.platformFee}</span>
                    </div>
                    <div className="flex justify-between text-slate-500">
                      <span>Statutory Deductions (TDS)</span>
                      <span>{selectedPayout.adjustments}</span>
                    </div>
                    <div className="flex justify-between font-extrabold text-slate-900 pt-1.5 border-t border-slate-100 text-sm">
                      <span>Net Settlement Transfer</span>
                      <span className="text-amber-700">{selectedPayout.netPayout}</span>
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-600">
                  <p>Settlement Rails: <strong>{selectedPayout.settlementRails}</strong></p>
                  <p className="mt-1">Scheduled Transfer Date: <strong>{selectedPayout.scheduledDate}</strong></p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  onClick={() => handleTogglePayoutHold(selectedPayout)}
                  className={`rounded-xl px-4 py-1.5 text-xs font-bold ${
                    selectedPayout.status === 'On Hold'
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'bg-amber-500 text-white hover:bg-amber-600'
                  }`}
                >
                  {selectedPayout.status === 'On Hold' ? 'Release Hold' : 'Place on Hold'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODAL: INITIATE REFUND */}
        {/* ========================================================================= */}
        {refundModalOpen && activeRefundTxn && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-xs p-4 animate-in fade-in duration-200">
            <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl border border-slate-200 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
                    <RotateCcw className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-sm">Initiate Refund</h3>
                    <p className="text-[10px] text-slate-400">{activeRefundTxn.id} • {activeRefundTxn.patient.name}</p>
                  </div>
                </div>
                <button onClick={() => setRefundModalOpen(false)} className="text-slate-400 hover:text-slate-900">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Refund Type</label>
                    <select
                      value={refundForm.type}
                      onChange={(e) => setRefundForm({ ...refundForm, type: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs text-slate-800 focus:bg-white focus:outline-none"
                    >
                      <option value="Full Refund">Full Refund (100%)</option>
                      <option value="Partial Refund">Partial Refund</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Refund Amount (₹)</label>
                    <input
                      type="number"
                      value={refundForm.amount}
                      onChange={(e) => setRefundForm({ ...refundForm, amount: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs text-slate-800 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Refund Justification *</label>
                  <select
                    value={refundForm.reason}
                    onChange={(e) => setRefundForm({ ...refundForm, reason: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs text-slate-800 focus:bg-white focus:outline-none"
                  >
                    <option value="Patient cancelled within policy">Patient cancelled within policy</option>
                    <option value="Doctor emergency unavailable">Doctor emergency unavailable</option>
                    <option value="Duplicate transaction error">Duplicate transaction error</option>
                    <option value="Technical consultation disruption">Technical consultation disruption</option>
                    <option value="Dispute resolution settlement">Dispute resolution settlement</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Auditor Remarks</label>
                  <input
                    type="text"
                    placeholder="Mandatory finance ledger notes..."
                    value={refundForm.notes}
                    onChange={(e) => setRefundForm({ ...refundForm, notes: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs text-slate-800 focus:bg-white focus:outline-none"
                  />
                </div>

                {refundError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-[11px] text-rose-800 font-semibold">
                    {refundError}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  onClick={() => setRefundModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  onClick={executeInitiateRefund}
                  className="rounded-xl bg-rose-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-rose-700 shadow-xs"
                >
                  Authorize Refund
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODAL: RESOLVE RECONCILIATION ISSUE */}
        {/* ========================================================================= */}
        {resolveIssueModalOpen && activeIssue && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-xs p-4 animate-in fade-in duration-200">
            <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl border border-slate-200 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-[#D97706]">
                    <ShieldCheck className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-sm">Resolve Discrepancy</h3>
                    <p className="text-[10px] text-slate-400">{activeIssue.id} • {activeIssue.issueType}</p>
                  </div>
                </div>
                <button onClick={() => setResolveIssueModalOpen(false)} className="text-slate-400 hover:text-slate-900">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Resolution Action</label>
                  <select
                    value={issueResolutionForm.action}
                    onChange={(e) => setIssueResolutionForm({ ...issueResolutionForm, action: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs text-slate-800 focus:bg-white focus:outline-none"
                  >
                    <option value="Force Reconcile">Force Reconcile (Verified Bank Statement)</option>
                    <option value="Adjust Ledger">Manual Ledger Journal Adjustment</option>
                    <option value="Attach Payout">Attach to Payout Batch</option>
                    <option value="Chargeback Evidence Submitted">Evidence Submitted to Bank</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Resolution Notes *</label>
                  <textarea
                    rows={2}
                    placeholder="Enter audit trail remarks for ledger sign-off..."
                    value={issueResolutionForm.notes}
                    onChange={(e) => setIssueResolutionForm({ ...issueResolutionForm, notes: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 p-2 text-xs text-slate-800 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  onClick={() => setResolveIssueModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  onClick={executeResolveIssue}
                  className="rounded-xl bg-[#D97706] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#B45309]"
                >
                  Mark Resolved
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </AdminLayout>
  );
}
