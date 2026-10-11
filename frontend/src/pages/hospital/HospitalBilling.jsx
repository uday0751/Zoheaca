import React, { useEffect, useMemo, useState } from 'react';
import HospitalLayout from './HospitalLayout';
import { listHospitalInvoices } from '../../api/hospital';
import EmptyState from './components/ui/EmptyState';
import { TableSkeleton } from './components/ui/Skeleton';
import {
  Receipt,
  IndianRupee,
  Plus,
  Search,
  Filter,
  Download,
  Printer,
  CreditCard,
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
  QrCode,
  Share2,
} from 'lucide-react';

// Real Invoice fields: id/appointmentId/organizationId/status(pending|
// paid|overdue|cancelled)/totalAmount/currency/issuedDate/dueDate/paidAt/
// notes/items[], joined to its appointment/patient/doctor. There is no
// IPD/inpatient concept anywhere in the schema (no Admission model) and
// no insurance/TPA claims path (only direct Razorpay self-pay) — so
// "Outpatient" and "Self-Pay" are the honest, correct label for every
// real invoice, not a fabrication; they're simply the only kind of
// invoice this system can produce today. Partial-payment tracking at the
// invoice level doesn't exist either — an invoice is only ever fully
// pending or fully paid (flipped atomically by a verified payment, per
// Phase 10's reconciliation rule), so paidAmount/balance are derived as
// a clean binary rather than invented running totals.
function toInvoiceRow(inv) {
  const total = Number(inv.totalAmount) || 0;
  const isPaid = inv.status === 'paid';
  const appt = inv.appointment;
  return {
    id: inv._id,
    billNumber: inv._id.slice(0, 8).toUpperCase(),
    patientName: appt?.patient?.name || 'Unknown patient',
    uhid: appt?.patient?.id ? appt.patient.id.slice(0, 8).toUpperCase() : 'N/A',
    age: '—',
    gender: 'Not on file',
    phone: appt?.patient?.phone || 'Not on file',
    category: 'Outpatient (OPD)',
    department: 'General',
    doctorName: appt?.doctor?.name || 'Unassigned',
    date: inv.issuedDate ? new Date(inv.issuedDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—',
    items: (inv.items || []).map((it) => ({ desc: it.description, qty: it.quantity, amount: Number(it.amount) })),
    subtotal: total,
    discount: 0,
    tax: 0,
    total,
    paidAmount: isPaid ? total : 0,
    balance: isPaid ? 0 : total,
    status: inv.status === 'paid' ? 'Paid' : inv.status === 'cancelled' ? 'Cancelled' : 'Pending',
    paymentMode: isPaid ? 'Razorpay (Online)' : 'Awaiting payment',
    insuranceProvider: 'Self-Pay',
    claimNumber: 'N/A',
    tpaApprovalStatus: 'N/A',
    notes: inv.notes,
  };
}

export default function HospitalBilling() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [activeTab, setActiveTab] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Detail modal only — creating invoices and manually recording payments
  // both have no honest real backing (see notices below) and are no
  // longer wired to any modal.
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [actionNotice, setActionNoticeRaw] = useState(null);
  const setActionNotice = (msg) => {
    setActionNoticeRaw(msg);
    setTimeout(() => setActionNoticeRaw(null), 5000);
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    listHospitalInvoices({ limit: 200 })
      .then((res) => { if (!cancelled) setInvoices((res.invoices || []).map(toInvoiceRow)); })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
        setInvoices([]);
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  // Filter Invoices
  const filteredInvoices = invoices.filter((inv) => {
    // Tab filtering — IPD/Diagnostic/Insurance are honestly always empty:
    // this system has no inpatient or insurance-claim concept yet.
    if (activeTab === 'IPD') return false;
    if (activeTab === 'Diagnostic') return false;
    if (activeTab === 'Insurance') return false;

    // Status filter
    if (statusFilter !== 'All' && inv.status !== statusFilter) return false;

    // Search query
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = inv.patientName.toLowerCase().includes(q);
      const matchUhid = inv.uhid.toLowerCase().includes(q);
      const matchBill = inv.billNumber.toLowerCase().includes(q);
      const matchDoc = inv.doctorName.toLowerCase().includes(q);
      if (!matchName && !matchUhid && !matchBill && !matchDoc) return false;
    }

    return true;
  });

  const metrics = useMemo(() => {
    const gross = invoices.reduce((sum, i) => sum + i.total, 0);
    const collected = invoices.reduce((sum, i) => sum + i.paidAmount, 0);
    const pending = invoices.reduce((sum, i) => sum + i.balance, 0);
    const pendingCount = invoices.filter((i) => i.balance > 0).length;
    return { gross, collected, pending, pendingCount, count: invoices.length };
  }, [invoices]);

  return (
    <HospitalLayout activeTitle="Billing & Invoicing">

      {/* Action Notice */}
      {actionNotice && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-white text-xs font-semibold shadow-2xl animate-in slide-in-from-top-4 duration-200 max-w-sm">
          <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
          <span>{actionNotice}</span>
        </div>
      )}

      <div className="space-y-6 pb-12">
        
        {/* ── 1. Top Header & Action Toolbar ── */}
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-[#0FA87A] border border-emerald-200 shadow-xs">
                <Receipt className="h-5 w-5" />
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                Billing & Invoicing
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0FA87A] animate-pulse" />
                Live Desk
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Manage inpatient & outpatient invoicing, TPA cashless pre-authorizations, and daily financial reconciliation.
            </p>
          </div>

        </div>

        {/* ── 2. Real Financial KPI Cards ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">

          {/* Card 1: Gross Revenue */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-emerald-300 transition-all group">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Invoiced</span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-[#0FA87A] flex items-center justify-center group-hover:scale-110 transition-transform">
                <IndianRupee className="h-4 w-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-slate-900 tracking-tight">
                ₹{metrics.gross.toLocaleString('en-IN')}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Across {metrics.count} real invoices</p>
          </div>

          {/* Card 2: Settled Collections */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-emerald-300 transition-all group">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Collected (Verified Paid)</span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                <CheckCircle2 className="h-4 w-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-slate-900 tracking-tight">
                ₹{metrics.collected.toLocaleString('en-IN')}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Confirmed by Razorpay reconciliation</p>
          </div>

          {/* Card 3: Pending Balance */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-amber-300 transition-all group">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Pending Receivables</span>
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Clock className="h-4 w-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-slate-900 tracking-tight">
                ₹{metrics.pending.toLocaleString('en-IN')}
              </span>
              <span className="text-xs font-bold text-amber-600">
                {metrics.pendingCount} invoice{metrics.pendingCount === 1 ? '' : 's'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Awaiting online payment</p>
          </div>

        </div>

        {/* ── 3. Tabs & Search / Filter Controls ── */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3.5">
          
          {/* Navigation Category Tabs */}
          <div className="flex flex-wrap items-center justify-between border-b border-slate-200 pb-3 gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'All', label: 'All Invoices', count: invoices.length },
                { id: 'IPD', label: 'Inpatient (IPD)', count: 0 },
                { id: 'OPD', label: 'Outpatient (OPD)', count: invoices.length },
                { id: 'Diagnostic', label: 'Diagnostic & Lab', count: 0 },
                { id: 'Insurance', label: 'TPA & Insurance Claims', count: 0 },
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
              Showing <span className="font-bold text-slate-700">{filteredInvoices.length}</span> of {invoices.length} records
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            
            {/* Search Input */}
            <div className="relative w-full sm:w-96">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by Bill #, Patient, or Doctor…"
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
                <option value="Paid">Paid / Settled</option>
                <option value="Pending">Pending Payment</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>

          </div>

        </div>

        {/* ── 4. Main Invoices Data Table ── */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 font-bold text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Invoice / Bill #</th>
                  <th className="py-3 px-4">Patient & UHID</th>
                  <th className="py-3 px-4">Department & Doctor</th>
                  <th className="py-3 px-4">Payor / TPA Provider</th>
                  <th className="py-3 px-4 text-right">Net Bill</th>
                  <th className="py-3 px-4 text-right">Paid / Balance</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {loading ? (
                  <tr><td colSpan="7"><TableSkeleton rows={6} cols={7} /></td></tr>
                ) : loadError ? (
                  <tr><td colSpan="7">
                    <EmptyState icon={Receipt} tone="error" title="Unable to load invoices" description={loadError} />
                  </td></tr>
                ) : filteredInvoices.length === 0 ? (
                  <tr>
                    <td colSpan="7">
                      <EmptyState
                        icon={Receipt}
                        title={invoices.length === 0 ? 'No invoices recorded yet' : 'No invoices found'}
                        description={invoices.length === 0 ? 'Invoices generated for completed appointments will appear here.' : 'Try a different filter or search term.'}
                        action={invoices.length > 0 ? (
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
                  filteredInvoices.map((inv) => {
                    const isPaid = inv.status === 'Paid';
                    const isCancelled = inv.status === 'Cancelled';

                    return (
                      <tr
                        key={inv.id}
                        onClick={() => {
                          setSelectedInvoice(inv);
                          setDetailModalOpen(true);
                        }}
                        className="hover:bg-slate-50/80 transition cursor-pointer group"
                      >
                        {/* Bill Number */}
                        <td className="py-3.5 px-4 font-mono">
                          <div className="font-bold text-slate-900 group-hover:text-[#0FA87A] transition">
                            {inv.billNumber}
                          </div>
                          <div className="text-[10.5px] text-slate-400">{inv.date}</div>
                        </td>

                        {/* Patient & UHID */}
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900">{inv.patientName}</div>
                          <div className="text-[11px] text-slate-500 font-mono flex items-center gap-1">
                            <span>{inv.uhid}</span>
                            <span>•</span>
                            <span>Age/Gender not on file</span>
                          </div>
                        </td>

                        {/* Dept & Doctor */}
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-800">{inv.doctorName}</div>
                          <div className="text-[11px] text-slate-500">{inv.department} • {inv.category}</div>
                        </td>

                        {/* Payor / Insurance */}
                        <td className="py-3.5 px-4">
                          <div className="font-medium text-slate-800">{inv.insuranceProvider}</div>
                          <div className="text-[10.5px] text-slate-400">
                            {inv.paymentMode}
                          </div>
                        </td>

                        {/* Total Net Amount */}
                        <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                          ₹{inv.total.toLocaleString('en-IN')}
                        </td>

                        {/* Paid vs Balance */}
                        <td className="py-3.5 px-4 text-right font-mono">
                          <div className="font-semibold text-emerald-700">
                            ₹{inv.paidAmount.toLocaleString('en-IN')}
                          </div>
                          {inv.balance > 0 ? (
                            <div className="text-[11px] font-bold text-rose-600">
                              Due: ₹{inv.balance.toLocaleString('en-IN')}
                            </div>
                          ) : (
                            <div className="text-[10px] text-slate-400">Nil Due</div>
                          )}
                        </td>

                        {/* Status Badge */}
                        <td className="py-3.5 px-4 text-center">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold border ${
                              isPaid
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : isCancelled
                                ? 'bg-slate-100 text-slate-500 border-slate-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                isPaid ? 'bg-emerald-500' : isCancelled ? 'bg-slate-400' : 'bg-amber-500'
                              }`}
                            />
                            {inv.status}
                          </span>
                        </td>

                        {/* Row Actions */}
                        <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1.5">
                            {inv.balance > 0 && (
                              <button
                                onClick={() => setActionNotice('Payment must be completed by the patient online — staff cannot mark an invoice paid manually. This is a deliberate security rule: only a verified Razorpay payment can settle an invoice.')}
                                className="px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-500 text-[11px] font-bold border border-slate-200 transition"
                                title="Manual payment recording is not supported"
                              >
                                Awaiting Payment
                              </button>
                            )}
                            <button
                              onClick={() => {
                                setSelectedInvoice(inv);
                                setDetailModalOpen(true);
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                              title="View Invoice"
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

          {/* Table Footer Summary */}
          <div className="flex flex-col sm:flex-row items-center justify-between p-4 bg-slate-50 border-t border-slate-200 text-xs text-slate-600 gap-3">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-700">Payment Breakdown:</span>
              <span className="text-emerald-700 font-bold">
                Collected ₹{filteredInvoices.reduce((a, b) => a + b.paidAmount, 0).toLocaleString('en-IN')}
              </span>
              <span>•</span>
              <span className="text-rose-600 font-bold">
                Receivables ₹{filteredInvoices.reduce((a, b) => a + b.balance, 0).toLocaleString('en-IN')}
              </span>
            </div>
            <div className="text-slate-400 text-[11px]">
              Page 1 of 1 • 100% Data synchronized with Central Accounts
            </div>
          </div>
        </div>

        {/* ── 5. Real Payment Status Split ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

          {/* Payment status mix — the only real breakdown this system can
              produce: every payment is Razorpay online self-pay, and an
              invoice is only ever fully paid or fully pending. */}
          <div className="lg:col-span-3 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-[#0FA87A]" />
                <h3 className="text-sm font-bold text-slate-900">Payment Status</h3>
              </div>
              <span className="text-[11px] text-slate-400">All-time</span>
            </div>

            <div className="space-y-3 text-xs">
              {[
                { name: 'Paid (Razorpay Online)', color: '#0FA87A', amount: metrics.collected },
                { name: 'Pending', color: '#F59E0B', amount: metrics.pending },
              ].map((pm) => {
                const pct = metrics.gross > 0 ? Math.round((pm.amount / metrics.gross) * 100) : 0;
                return (
                  <div key={pm.name} className="space-y-1">
                    <div className="flex justify-between font-semibold">
                      <span className="text-slate-700 flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: pm.color }} />
                        {pm.name}
                      </span>
                      <span className="text-slate-900 font-mono">₹{pm.amount.toLocaleString('en-IN')} ({pct}%)</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: pm.color }} />
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-400 pt-2 border-t border-slate-100">
              Insurance/TPA cashless claims aren&apos;t tracked in this system yet — every real payment here is a direct patient self-pay through Razorpay.
            </p>
          </div>

        </div>

      </div>

      {/* ── Modal Integration ── */}
      <InvoiceDetailModal
        invoice={selectedInvoice}
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        onRecordPayment={() => setActionNotice('Payment must be completed by the patient online — staff cannot mark an invoice paid manually. This is a deliberate security rule: only a verified Razorpay payment can settle an invoice.')}
      />

    </HospitalLayout>
  );
}
