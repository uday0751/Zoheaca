import React, { useEffect, useMemo, useState } from 'react';
import HospitalLayout from './HospitalLayout';
import { listHospitalPayments } from '../../api/hospital';
import EmptyState from './components/ui/EmptyState';
import { TableSkeleton } from './components/ui/Skeleton';
import {
  CreditCard,
  IndianRupee,
  Plus,
  Search,
  Filter,
  Download,
  Printer,
  QrCode,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  AlertTriangle,
  FileText,
  ShieldCheck,
  TrendingUp,
  ArrowUpRight,
  ChevronRight,
  Eye,
  SlidersHorizontal,
  RefreshCw,
  Smartphone,
  Banknote,
  Share2,
  Wifi,
  Battery,
  Layers,
  ArrowDownLeft,
} from 'lucide-react';

import PaymentReceiptModal from './components/PaymentReceiptModal';

// Real Payment fields: id/invoiceId/patientId/organizationId/provider
// (always 'razorpay' — Phase 10 wired exactly one provider)/
// providerOrderId/providerPaymentId/amount/currency/status(created|
// pending|paid|failed|refunded)/errorCode/errorMessage/createdAt. There
// is no cash/card/UPI/POS-terminal/cashier-counter concept anywhere in
// the schema — every real payment here is the same one online method,
// so a fabricated "payment mix" would be actively misleading. UTR is
// represented by Razorpay's own real payment id.
function toTxnRow(p) {
  const isRefunded = p.status === 'refunded';
  const isFailed = p.status === 'failed';
  return {
    id: p._id,
    date: p.createdAt ? new Date(p.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—',
    patientName: p.patient?.name || 'Unknown patient',
    uhid: p.patient?.id ? p.patient.id.slice(0, 8).toUpperCase() : 'N/A',
    billNumber: p.invoiceId ? p.invoiceId.slice(0, 8).toUpperCase() : 'N/A',
    paymentType: 'Consultation invoice',
    utr: p.providerPaymentId || p.providerOrderId || 'Not yet assigned',
    paymentMethod: 'Razorpay (Online)',
    counter: 'Online — no physical counter',
    cashierName: 'Self-service (patient)',
    amount: Number(p.amount) || 0,
    status: isRefunded ? 'Refunded' : isFailed ? 'Failed' : p.status === 'paid' ? 'Settled' : 'Processing',
  };
}

export default function HospitalPayments() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [activeTab, setActiveTab] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [selectedTxn, setSelectedTxn] = useState(null);
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);

  const [actionNoticeRaw, setActionNoticeRaw] = useState(null);
  const actionNotice = (msg) => {
    setActionNoticeRaw(msg);
    setTimeout(() => setActionNoticeRaw(null), 5000);
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    listHospitalPayments()
      .then((rows) => { if (!cancelled) setTransactions(rows.map(toTxnRow)); })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
        setTransactions([]);
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const metrics = useMemo(() => {
    const total = transactions.filter((t) => t.status === 'Settled').reduce((s, t) => s + t.amount, 0);
    const refunds = transactions.filter((t) => t.status === 'Refunded');
    const failed = transactions.filter((t) => t.status === 'Failed').length;
    return {
      total,
      settledCount: transactions.filter((t) => t.status === 'Settled').length,
      refundsAmount: refunds.reduce((s, t) => s + t.amount, 0),
      refundsCount: refunds.length,
      failed,
    };
  }, [transactions]);

  // Filter Transactions
  const filteredTransactions = transactions.filter((txn) => {
    if (activeTab === 'Refunds' && txn.status !== 'Refunded') return false;
    if (statusFilter !== 'All' && txn.status !== statusFilter) return false;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchId = txn.id.toLowerCase().includes(q);
      const matchUtr = txn.utr.toLowerCase().includes(q);
      const matchName = txn.patientName.toLowerCase().includes(q);
      const matchUhid = txn.uhid.toLowerCase().includes(q);
      const matchBill = txn.billNumber.toLowerCase().includes(q);
      if (!matchId && !matchUtr && !matchName && !matchUhid && !matchBill) return false;
    }

    return true;
  });

  return (
    <HospitalLayout activeTitle="Payments & Collections">
      
      {/* Action Notice */}
      {actionNoticeRaw && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-white text-xs font-semibold shadow-2xl animate-in slide-in-from-top-4 duration-200 max-w-sm">
          <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
          <span>{actionNoticeRaw}</span>
        </div>
      )}

      <div className="space-y-6 pb-12">

        {/* ── 1. Top Header ── */}
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-[#0FA87A] border border-emerald-200 shadow-xs">
                <CreditCard className="h-5 w-5" />
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                Payments & Collections
              </h1>
            </div>
            <p className="text-xs text-slate-500">
              Real Razorpay payment records for this organization&apos;s appointments.
            </p>
          </div>

          {/* Action button */}
          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
            <button
              onClick={() => actionNotice('Manual payment collection isn’t supported here — patients pay online through Razorpay, and staff cannot record a cash/card payment on their behalf. This is a deliberate security rule from Phase 10.')}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-500 text-xs font-bold shadow-sm transition"
            >
              <Plus className="h-4 w-4" />
              <span>Collect Payment</span>
            </button>
          </div>
        </div>

        {/* ── 2. Real Payment KPI Cards ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">

          {/* Card 1: Total Settled */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-emerald-300 transition-all group">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Settled</span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-[#0FA87A] flex items-center justify-center group-hover:scale-110 transition-transform">
                <IndianRupee className="h-4 w-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-slate-900 tracking-tight">
                ₹{metrics.total.toLocaleString('en-IN')}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">{metrics.settledCount} verified Razorpay payments</p>
          </div>

          {/* Card 2: Failed Attempts */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-amber-300 transition-all group">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Failed Attempts</span>
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                <AlertTriangle className="h-4 w-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-slate-900 tracking-tight">{metrics.failed}</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Never resulted in a paid invoice</p>
          </div>

          {/* Card 3: Refunds */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-rose-300 transition-all group">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Refunds</span>
              <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                <ArrowDownLeft className="h-4 w-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-slate-900 tracking-tight">
                ₹{metrics.refundsAmount.toLocaleString('en-IN')}
              </span>
              <span className="text-xs font-bold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">
                {metrics.refundsCount}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Processed through Razorpay</p>
          </div>

        </div>

        {/* ── 4. Tabs & Search / Filter Controls ── */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3.5">
          
          {/* Tabs */}
          <div className="flex flex-wrap items-center justify-between border-b border-slate-200 pb-3 gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'All', label: 'All Transactions', count: transactions.length },
                { id: 'Refunds', label: 'Refunds', count: transactions.filter((t) => t.status === 'Refunded').length },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                    activeTab === tab.id
                      ? 'bg-[#0FA87A] text-white shadow-xs'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                      activeTab === tab.id ? 'bg-white/25 text-white' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            <div className="text-xs text-slate-400 font-medium">
              Showing <span className="font-bold text-slate-700">{filteredTransactions.length}</span> records
            </div>
          </div>

          {/* Search & Counter Filters */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            
            {/* Search Input */}
            <div className="relative w-full sm:w-96">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by Txn ID, Razorpay ID, Patient, or Bill #…"
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:border-[#0FA87A] focus:bg-white focus:outline-none transition"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  ×
                </button>
              )}
            </div>

            {/* Status Dropdown */}
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 font-semibold focus:border-[#0FA87A] focus:outline-none"
              >
                <option value="All">All Statuses</option>
                <option value="Settled">Settled / Cleared</option>
                <option value="Refunded">Refunded</option>
                <option value="Failed">Failed</option>
                <option value="Processing">Processing</option>
              </select>
            </div>

          </div>

        </div>

        {/* ── 5. Main Payment Transactions Table ── */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 font-bold text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Transaction ID & UTR</th>
                  <th className="py-3 px-4">Patient & UHID</th>
                  <th className="py-3 px-4">Encounter / Purpose</th>
                  <th className="py-3 px-4">Payment Method</th>
                  <th className="py-3 px-4">Counter & Cashier</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {loading ? (
                  <tr><td colSpan="7"><TableSkeleton rows={6} cols={7} /></td></tr>
                ) : loadError ? (
                  <tr><td colSpan="7">
                    <EmptyState icon={CreditCard} tone="error" title="Unable to load payments" description={loadError} />
                  </td></tr>
                ) : filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan="7">
                      <EmptyState
                        icon={CreditCard}
                        title={transactions.length === 0 ? 'No payments recorded yet' : 'No payments found'}
                        description={transactions.length === 0 ? 'Verified patient payments will appear here.' : 'Try a different filter or search term.'}
                        action={transactions.length > 0 ? (
                          <button
                            onClick={() => { setSearchQuery(''); setStatusFilter('All'); setActiveTab('All'); }}
                            className="text-xs font-semibold text-emerald-600 hover:text-emerald-800"
                          >
                            Reset all filters
                          </button>
                        ) : undefined}
                      />
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((txn) => {
                    return (
                      <tr
                        key={txn.id}
                        onClick={() => {
                          setSelectedTxn(txn);
                          setReceiptModalOpen(true);
                        }}
                        className="hover:bg-slate-50/80 transition cursor-pointer group"
                      >
                        {/* Txn ID */}
                        <td className="py-3.5 px-4 font-mono">
                          <div className="font-bold text-slate-900 group-hover:text-[#0FA87A] transition">
                            {txn.id}
                          </div>
                          <div className="text-[10.5px] text-slate-400">{txn.date}</div>
                        </td>

                        {/* Patient & UHID */}
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900">{txn.patientName}</div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            {txn.uhid} • Bill: {txn.billNumber}
                          </div>
                        </td>

                        {/* Purpose */}
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-800">{txn.paymentType}</div>
                          <div className="text-[10.5px] text-slate-400 font-mono truncate max-w-[160px]">
                            {txn.utr}
                          </div>
                        </td>

                        {/* Method */}
                        <td className="py-3.5 px-4">
                          <div className="font-medium text-slate-900 flex items-center gap-1.5">
                            <Smartphone className="h-3.5 w-3.5 text-[#0FA87A]" />
                            <span>{txn.paymentMethod}</span>
                          </div>
                        </td>

                        {/* Counter & Cashier */}
                        <td className="py-3.5 px-4">
                          <div className="font-medium text-slate-800">{txn.counter}</div>
                          <div className="text-[11px] text-slate-400">{txn.cashierName}</div>
                        </td>

                        {/* Amount */}
                        <td className="py-3.5 px-4 text-right font-mono">
                          <div className={`font-extrabold text-sm ${txn.status === 'Refunded' ? 'text-rose-600' : 'text-slate-900'}`}>
                            {txn.status === 'Refunded' ? '-' : '+'}₹{Math.abs(txn.amount).toLocaleString('en-IN')}
                          </div>
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4 text-center">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold border ${
                              txn.status === 'Settled'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : txn.status === 'Refunded'
                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                : txn.status === 'Failed'
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                            }`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${
                              txn.status === 'Settled' ? 'bg-emerald-500' : txn.status === 'Refunded' ? 'bg-rose-500' : txn.status === 'Failed' ? 'bg-amber-500' : 'bg-slate-400'
                            }`} />
                            {txn.status}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => {
                                setSelectedTxn(txn);
                                setReceiptModalOpen(true);
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                              title="View Payment Slip"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Table Footer */}
          <div className="flex flex-col sm:flex-row items-center justify-between p-4 bg-slate-50 border-t border-slate-200 text-xs text-slate-600 gap-3">
            <div className="flex items-center gap-2 font-semibold">
              <span>Total Volume in View:</span>
              <span className="text-emerald-700 font-bold font-mono">
                ₹{filteredTransactions.reduce((acc, t) => acc + t.amount, 0).toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>

      </div>

      {/* ── Modal ── */}
      <PaymentReceiptModal
        transaction={selectedTxn}
        isOpen={receiptModalOpen}
        onClose={() => setReceiptModalOpen(false)}
      />

    </HospitalLayout>
  );
}
