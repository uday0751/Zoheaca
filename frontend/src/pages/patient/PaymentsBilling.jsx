import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import PatientNavbar from '../../components/navbar/PatientNavbar';
import ZoheacaLogo, { ZoheacaLogoMark } from '../../components/brand/ZoheacaLogo';
import { listMyPayments, getPaymentEvents } from '../../api/payments';
import {
  Download,
  Search,
  AlertCircle,
  X,
  Building2,
  Printer,
  ShieldCheck,
  Receipt,
  Check,
  ArrowRight,
} from 'lucide-react';

export default function PaymentsBilling() {
  // Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All'); // All | Completed | Pending | Failed
  const [dateFilter, setDateFilter] = useState('All Time');

  // Modals & Interactivity
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [payingTransaction, setPayingTransaction] = useState(null);

  // Real payment history — fetched from the patient's own Postgres
  // payment records. A genuinely empty result (no payments made yet) is
  // an honest outcome, never a reason to substitute fabricated invoices.
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [receiptEvents, setReceiptEvents] = useState([]);
  const [receiptEventsLoading, setReceiptEventsLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    listMyPayments()
      .then((data) => {
        if (!cancelled) setTransactions(data || []);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
        setTransactions([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const STATUS_LABEL = { paid: 'Completed', pending: 'Pending', created: 'Pending', failed: 'Failed', refunded: 'Refunded' };

  const formatAmount = (t) => `${t?.currency === 'INR' || !t?.currency ? '₹' : `${t.currency} `}${Number(t.amount || 0).toLocaleString('en-IN')}`;
  const formatDate = (t) =>
    t.createdAt ? new Date(t.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

  const openReceipt = (txn) => {
    setSelectedReceipt(txn);
    setReceiptEvents([]);
    setReceiptEventsLoading(true);
    getPaymentEvents(txn.id)
      .then((events) => setReceiptEvents(events || []))
      .catch(() => setReceiptEvents([]))
      .finally(() => setReceiptEventsLoading(false));
  };

  const sumByStatuses = (statuses) =>
    transactions
      .filter((t) => statuses.includes(t.status))
      .reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const totalSpent = sumByStatuses(['paid']);
  const totalPending = sumByStatuses(['pending', 'created']);
  const paidCount = transactions.filter((t) => t.status === 'paid').length;
  const pendingCount = transactions.filter((t) => ['pending', 'created'].includes(t.status)).length;

  // Filtered List
  const filteredTransactions = transactions.filter((t) => {
    const label = STATUS_LABEL[t.status] || t.status;
    const matchesStatus = statusFilter === 'All' || label === statusFilter;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      t.id.toLowerCase().includes(q) ||
      (t.provider || '').toLowerCase().includes(q) ||
      (t.providerPaymentId || '').toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-[#F8FAFD] text-slate-800 font-sans flex flex-col antialiased selection:bg-emerald-100 selection:text-emerald-900">
      
      {/* ─────────────────────────────────────────────────────────────
          1. HEADER / NAVBAR
      ───────────────────────────────────────────────────────────── */}
      <PatientNavbar activePage="payments" theme="green" />

      {/* ─────────────────────────────────────────────────────────────
          2. MAIN CONTENT AREA
      ───────────────────────────────────────────────────────────── */}
      <main className="flex-1 max-w-[1240px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        
        {/* Top Header & Statement Action */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Payments & Billing
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B] mt-1">
              View your healthcare payments, invoices and transaction history.
            </p>
          </div>

          <button
            type="button"
            disabled
            title="Statement export isn't connected yet"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-400 font-bold text-xs sm:text-sm shadow-2xs shrink-0 cursor-not-allowed"
          >
            <Download className="w-4 h-4 text-slate-300" />
            <span>Download Statement</span>
          </button>
        </div>

        {/* ── 3 COMPACT SUMMARY CARDS ── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mt-6 mb-10">

          {/* Card 1: Total Spent */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-2xs">
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
              TOTAL SPENT
            </div>
            <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              ₹{totalSpent.toLocaleString('en-IN')}
            </div>
            <div className="text-[11px] text-slate-500 font-medium mt-1.5 flex items-center gap-1">
              <span>{paidCount} completed payment{paidCount === 1 ? '' : 's'}</span>
            </div>
          </div>

          {/* Card 2: Pending */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-2xs">
            <div className="text-xs font-bold text-amber-700 uppercase tracking-wider mb-2 flex items-center justify-between">
              <span>PENDING</span>
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-amber-700 tracking-tight">
              ₹{totalPending.toLocaleString('en-IN')}
            </div>
            <div className="text-[11px] text-slate-500 font-medium mt-1.5">
              {pendingCount} outstanding payment{pendingCount === 1 ? '' : 's'}
            </div>
          </div>

          {/* Card 3: Completed */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-2xs">
            <div className="text-xs font-bold text-emerald-700 uppercase tracking-wider mb-2 flex items-center justify-between">
              <span>COMPLETED</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-emerald-700 tracking-tight">
              {paidCount}
            </div>
            <div className="text-[11px] text-slate-500 font-medium mt-1.5">
              Receipt{paidCount === 1 ? '' : 's'} available below
            </div>
          </div>

        </div>

        {/* ── PAYMENT HISTORY HEADER & CONTROLS ── */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
          
          {/* Controls Bar */}
          <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Payment History
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                All OPD appointments, diagnostic tests, and health package invoices.
              </p>
            </div>

            {/* Filters Row */}
            <div className="flex flex-wrap items-center gap-3">
              
              {/* Search */}
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search payments..."
                  className="w-full h-9 pl-9 pr-3 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#0FA87A]"
                />
              </div>

              {/* Status Filter Tabs */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs font-semibold">
                {['All', 'Completed', 'Pending', 'Failed'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-md transition cursor-pointer ${
                      statusFilter === st
                        ? 'bg-white text-slate-900 shadow-2xs font-bold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

            </div>

          </div>

          {/* ── DESKTOP TABLE ── */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFD] border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-6">Transaction</th>
                  <th className="py-3.5 px-6">Healthcare Provider</th>
                  <th className="py-3.5 px-6">Service</th>
                  <th className="py-3.5 px-6">Date</th>
                  <th className="py-3.5 px-6">Amount</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400">
                      Loading your payment history…
                    </td>
                  </tr>
                ) : loadError ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-rose-600">
                      {loadError}
                    </td>
                  </tr>
                ) : filteredTransactions.length > 0 ? (
                  filteredTransactions.map((item) => {
                    const label = STATUS_LABEL[item.status] || item.status;
                    return (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">

                      {/* Transaction ID */}
                      <td className="py-4 px-6 font-bold text-slate-900 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Receipt className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="font-mono text-[11px]">{item.id.slice(0, 8)}</span>
                        </div>
                      </td>

                      {/* Payment provider */}
                      <td className="py-4 px-6 font-semibold text-slate-900">
                        <div className="flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-[#0FA87A] shrink-0" />
                          <span className="capitalize">{item.provider}</span>
                        </div>
                      </td>

                      {/* Reference */}
                      <td className="py-4 px-6 text-slate-600 max-w-xs truncate font-mono text-[11px]">
                        {item.providerPaymentId || item.providerOrderId || '—'}
                      </td>

                      {/* Date */}
                      <td className="py-4 px-6 text-slate-500 whitespace-nowrap">
                        {formatDate(item)}
                      </td>

                      {/* Amount */}
                      <td className="py-4 px-6 font-bold text-slate-900 whitespace-nowrap">
                        {formatAmount(item)}
                      </td>

                      {/* Status */}
                      <td className="py-4 px-6 whitespace-nowrap">
                        {label === 'Completed' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                            Completed
                          </span>
                        )}
                        {label === 'Pending' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                            Pending
                          </span>
                        )}
                        {label === 'Failed' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                            Failed
                          </span>
                        )}
                        {label === 'Refunded' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold text-slate-600 bg-slate-100 border border-slate-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                            Refunded
                          </span>
                        )}
                      </td>

                      {/* Action */}
                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        {label === 'Completed' && (
                          <button
                            type="button"
                            onClick={() => openReceipt(item)}
                            className="text-[#0FA87A] hover:text-[#0c8e66] font-bold text-xs hover:underline cursor-pointer"
                          >
                            View Receipt
                          </button>
                        )}
                        {(label === 'Pending' || label === 'Failed') && (
                          <button
                            type="button"
                            onClick={() => setPayingTransaction(item)}
                            className={`px-3 py-1 rounded-lg font-bold text-xs transition cursor-pointer ${
                              label === 'Failed'
                                ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                                : 'bg-[#0FA87A] hover:bg-[#0c8e66] text-white shadow-2xs'
                            }`}
                          >
                            {label === 'Failed' ? 'Retry Payment' : 'Pay Now'}
                          </button>
                        )}
                      </td>

                    </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400">
                      {transactions.length === 0
                        ? 'No payments on record yet.'
                        : 'No transactions found matching your criteria.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* ── MOBILE CARDS LAYOUT ── */}
          <div className="md:hidden divide-y divide-slate-100 p-4 space-y-4">
            {loading ? (
              <p className="py-6 text-center text-xs text-slate-400">Loading your payment history…</p>
            ) : loadError ? (
              <p className="py-6 text-center text-xs text-rose-600">{loadError}</p>
            ) : filteredTransactions.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                {transactions.length === 0 ? 'No payments on record yet.' : 'No transactions found matching your criteria.'}
              </p>
            ) : (
              filteredTransactions.map((item) => {
                const label = STATUS_LABEL[item.status] || item.status;
                return (
                <div key={item.id} className="pt-4 first:pt-0 text-xs space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-slate-900">{item.id.slice(0, 8)}</span>
                    {label === 'Completed' && (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        Completed
                      </span>
                    )}
                    {label === 'Pending' && (
                      <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                        Pending
                      </span>
                    )}
                    {label === 'Failed' && (
                      <span className="text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200">
                        Failed
                      </span>
                    )}
                    {label === 'Refunded' && (
                      <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                        Refunded
                      </span>
                    )}
                  </div>

                  <div className="text-slate-900 font-bold capitalize">{item.provider}</div>
                  <div className="text-slate-500 font-mono text-[11px]">{item.providerPaymentId || item.providerOrderId || '—'}</div>

                  <div className="flex items-center justify-between pt-1 text-slate-600">
                    <span>{formatDate(item)}</span>
                    <span className="font-extrabold text-sm text-slate-900">{formatAmount(item)}</span>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-end">
                    {label === 'Completed' && (
                      <button
                        type="button"
                        onClick={() => openReceipt(item)}
                        className="text-[#0FA87A] hover:text-[#0c8e66] font-bold text-xs"
                      >
                        View Receipt →
                      </button>
                    )}
                    {(label === 'Pending' || label === 'Failed') && (
                      <button
                        type="button"
                        onClick={() => setPayingTransaction(item)}
                        className={`px-4 py-1.5 rounded-lg font-bold text-xs ${
                          label === 'Failed'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-[#0FA87A] text-white'
                        }`}
                      >
                        {label === 'Failed' ? 'Retry Payment' : 'Pay Now'}
                      </button>
                    )}
                  </div>
                </div>
                );
              })
            )}
          </div>

        </div>

        {/* ── SECURITY NOTE ── */}
        <div className="mt-8 flex items-center justify-center gap-2 text-xs text-slate-500 text-center">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>All transactions are 256-bit encrypted and processed via RBI-licensed PCI-DSS payment gateways.</span>
        </div>

      </main>

      {/* ─────────────────────────────────────────────────────────────
          3. RECEIPT / INVOICE MODAL (Exact Professional Healthcare Invoice)
      ───────────────────────────────────────────────────────────── */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl border border-slate-200 text-left">
            
            {/* Modal Header */}
            <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <ZoheacaLogoMark size="sm" />
                <div>
                  <h3 className="text-base font-bold text-white leading-tight">Zoheaca Healthcare</h3>
                  <p className="text-[11px] text-emerald-300">Official Payment Receipt & Tax Invoice</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedReceipt(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Receipt Body */}
            <div className="p-6 space-y-6 text-xs text-slate-700 max-h-[70vh] overflow-y-auto">

              {/* Top Meta Bar */}
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase">Payment ID</div>
                  <div className="font-mono font-bold text-slate-900 text-sm">{selectedReceipt.id}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase">Paid On</div>
                  <div className="font-mono font-semibold text-slate-600">{formatDate(selectedReceipt)}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase">Payment Status</div>
                  <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    <Check className="w-3 h-3" />
                    <span>{(STATUS_LABEL[selectedReceipt.status] || selectedReceipt.status).toUpperCase()}</span>
                  </span>
                </div>
              </div>

              {/* Payment Details Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80">
                  <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">Payment Gateway</div>
                  <div className="font-bold text-slate-900 text-sm capitalize">{selectedReceipt.provider}</div>
                  <div className="text-slate-500 text-[11px] mt-0.5 font-mono">{selectedReceipt.providerPaymentId || selectedReceipt.providerOrderId || '—'}</div>
                </div>

                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80">
                  <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">Amount Paid</div>
                  <div className="font-bold text-slate-900 text-base">{formatAmount(selectedReceipt)}</div>
                </div>
              </div>

              {/* Real Event Timeline */}
              <div>
                <div className="text-[11px] font-bold uppercase text-slate-400 mb-2">Transaction Timeline</div>
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  {receiptEventsLoading ? (
                    <p className="py-4 text-center text-slate-400">Loading events…</p>
                  ) : receiptEvents.length === 0 ? (
                    <p className="py-4 text-center text-slate-400">No provider events recorded for this payment.</p>
                  ) : (
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase font-bold border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 px-3">Event</th>
                          <th className="py-2.5 px-3 text-right">When</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {receiptEvents.map((ev) => (
                          <tr key={ev.id}>
                            <td className="py-2.5 px-3 font-medium text-slate-800">{ev.eventType}</td>
                            <td className="py-2.5 px-3 text-right text-slate-500 font-mono">{formatDate(ev)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>

            </div>

            {/* Modal Actions */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs transition flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Receipt</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled
                  title="PDF export isn't connected yet"
                  className="px-4 py-2 rounded-xl bg-slate-200 text-slate-400 font-bold text-xs flex items-center gap-1.5 cursor-not-allowed"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedReceipt(null)}
                  className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs transition cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          4. PAY NOW / CHECKOUT SIMULATION MODAL
      ───────────────────────────────────────────────────────────── */}
      {payingTransaction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200 text-left">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">Instant Healthcare Checkout</h3>
                <p className="text-xs text-emerald-300 mt-0.5">{payingTransaction.provider}</p>
              </div>
              <button onClick={() => setPayingTransaction(null)} className="text-white/80 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="p-4 bg-emerald-50/60 rounded-xl border border-emerald-100 flex items-center justify-between">
                <div>
                  <div className="text-slate-500 font-semibold capitalize">{payingTransaction.provider} payment</div>
                  <div className="font-bold text-slate-900 text-sm mt-0.5 font-mono">{payingTransaction.id.slice(0, 8)}</div>
                </div>
                <div className="text-xl font-extrabold text-[#0FA87A]">
                  {formatAmount(payingTransaction)}
                </div>
              </div>

              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-800 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Online checkout from this page isn't available yet — please pay at the clinic/hospital counter and it will reflect here once confirmed.</span>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPayingTransaction(null)}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          5. DEEP SLATE FOOTER
      ───────────────────────────────────────────────────────────── */}
      <footer className="w-full bg-slate-900 text-white pt-14 pb-8 border-t border-slate-800 text-left mt-auto">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8 pb-12 border-b border-slate-800">
            {/* Column 1: Brand */}
            <div className="lg:col-span-2 space-y-4">
              <ZoheacaLogo to="/" size="sm" textColor="text-white" />
              <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
                Your trusted partner in healthcare. Find care, manage records and access better health support anytime.
              </p>
              <div className="flex items-center gap-3 text-slate-400 text-xs">
                <span className="w-7 h-7 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center cursor-pointer transition">f</span>
                <span className="w-7 h-7 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center cursor-pointer transition">ig</span>
                <span className="w-7 h-7 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center cursor-pointer transition">x</span>
                <span className="w-7 h-7 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center cursor-pointer transition">yt</span>
                <span className="w-7 h-7 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center cursor-pointer transition">in</span>
              </div>
            </div>

            {/* Column 2: Discover */}
            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3.5">Discover</h5>
              <ul className="space-y-2 text-xs text-slate-400 font-normal">
                <li><Link to="/find-doctors" className="hover:text-white transition">Find Doctors</Link></li>
                <li><Link to="/hospitals" className="hover:text-white transition">Hospitals</Link></li>
                <li><Link to="/hospitals" className="hover:text-white transition">Clinics</Link></li>
                <li><Link to="/lab-tests" className="hover:text-white transition">Lab Tests</Link></li>
                <li><Link to="/health-packages" className="hover:text-white transition">Health Packages</Link></li>
              </ul>
            </div>

            {/* Column 3: Policies */}
            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3.5">Policies</h5>
              <ul className="space-y-2 text-xs text-slate-400 font-normal">
                <li><Link to="/patient/appointments" className="hover:text-white transition">My Appointments</Link></li>
                <li><Link to="/health-records" className="hover:text-white transition">Health Records</Link></li>
                <li><Link to="/family-healthcare" className="hover:text-white transition">Family</Link></li>
                <li><Link to="/patient/billing" className="text-[#0FA87A] font-semibold transition">Payments</Link></li>
              </ul>
            </div>

            {/* Column 4: Support */}
            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3.5">Support</h5>
              <ul className="space-y-2 text-xs text-slate-400 font-normal">
                <li><Link to="/help-center" className="hover:text-white transition">Help Center</Link></li>
                <li><Link to="/contact" className="hover:text-white transition">Contact Us</Link></li>
                <li><Link to="/emergency" className="hover:text-white transition">Support</Link></li>
                <li><Link to="/about" className="hover:text-white transition">Terms of Service</Link></li>
                <li><Link to="/about" className="hover:text-white transition">Privacy Policy</Link></li>
              </ul>
            </div>

            {/* Column 5: Company & Newsletter */}
            <div className="lg:col-span-2 space-y-4">
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">Stay updated</h5>
              <p className="text-xs text-slate-400 leading-relaxed">
                Subscribe to get health tips and updates.
              </p>
              <form onSubmit={(e) => e.preventDefault()} className="flex items-center gap-1.5">
                <input
                  type="email"
                  required
                  disabled
                  placeholder="Coming soon"
                  title="Newsletter signup isn't connected yet"
                  className="h-10 px-3.5 rounded-lg bg-slate-800/80 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#0FA87A] w-full disabled:opacity-50 disabled:cursor-not-allowed"
                />
                <button
                  type="submit"
                  disabled
                  title="Newsletter signup isn't connected yet"
                  className="h-10 px-3.5 rounded-lg bg-[#0FA87A]/50 text-white flex items-center justify-center shrink-0 cursor-not-allowed"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>

          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <div>© 2026 Zoheaca Healthcare. All rights reserved.</div>
            <div className="text-xs text-slate-400 flex items-center gap-1">
              <span>Made with</span>
              <span className="text-rose-500">❤️</span>
              <span>for better healthcare</span>
            </div>
          </div>

        </div>
      </footer>

    </div>
  );
}
