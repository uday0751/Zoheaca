import React from 'react';
import {
  X,
  Printer,
  CheckCircle2,
  Clock,
  AlertCircle,
  Building2,
  Phone,
  Mail,
  ShieldCheck,
  CreditCard,
  QrCode,
  IndianRupee,
  FileCheck,
} from 'lucide-react';

export default function InvoiceDetailModal({ invoice, isOpen, onClose, onRecordPayment }) {
  if (!isOpen || !invoice) return null;

  const isPaid = invoice.status === 'Paid';
  const isPartial = invoice.status === 'Partial';
  const isPending = invoice.status === 'Pending';
  const isInsurance = invoice.status === 'Insurance Processing';

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs overflow-y-auto">
      <div className="flex w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-200 my-8">
        
        {/* Header Bar */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-[#0FA87A] border border-emerald-200 shadow-xs">
              <FileCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h3 className="text-base font-bold text-slate-900">{invoice.billNumber}</h3>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold border ${
                    isPaid
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : isPartial
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : isInsurance
                      ? 'bg-purple-50 text-purple-700 border-purple-200'
                      : 'bg-rose-50 text-rose-700 border-rose-200'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isPaid ? 'bg-emerald-500' : isPartial ? 'bg-amber-500' : isInsurance ? 'bg-purple-500' : 'bg-rose-500'
                    }`}
                  />
                  {invoice.status}
                </span>
              </div>
              <p className="text-xs text-slate-500">Generated on {invoice.date} • {invoice.category}</p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-xs transition"
              title="Print Bill Receipt"
            >
              <Printer className="h-3.5 w-3.5 text-slate-500" />
              <span>Print</span>
            </button>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Printable Bill Paper View */}
        <div className="p-6 sm:p-8 space-y-6 text-slate-800 bg-white max-h-[75vh] overflow-y-auto">
          
          {/* Hospital Brand Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-6 border-b border-slate-200 gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#0FA87A] flex items-center justify-center text-white font-black text-lg shadow-sm">
                Z
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">Zoheaca Super-Speciality Hospital</h2>
                <p className="text-xs text-slate-500">NABH & NABL Accredited Healthcare Network • GSTIN: 07AAACZ1234F1Z5</p>
                <p className="text-[11px] text-slate-400">Main Campus: Sector 62, Institutional Area, New Delhi NCR • Tel: +91 11 4000 8888</p>
              </div>
            </div>

            <div className="text-left sm:text-right text-xs bg-slate-50 p-3 rounded-xl border border-slate-100 min-w-[180px]">
              <p className="font-bold text-slate-900">Tax Invoice / Receipt</p>
              <p className="text-slate-600 font-mono text-[11px] mt-0.5">Bill: {invoice.billNumber}</p>
              <p className="text-slate-500 text-[11px]">Date: {invoice.date}</p>
            </div>
          </div>

          {/* Patient & Doctor Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50/70 p-4 rounded-xl border border-slate-200/80 text-xs">
            <div className="space-y-1.5">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">PATIENT DETAILS</span>
              <p className="text-sm font-bold text-slate-900">{invoice.patientName}</p>
              <div className="grid grid-cols-2 gap-x-2 text-slate-600">
                <p><span className="font-medium text-slate-500">UHID:</span> {invoice.uhid}</p>
                <p><span className="font-medium text-slate-500">Age/Gender:</span> {invoice.age}Y / {invoice.gender}</p>
                <p><span className="font-medium text-slate-500">Phone:</span> {invoice.phone}</p>
                <p><span className="font-medium text-slate-500">Department:</span> {invoice.department}</p>
              </div>
            </div>

            <div className="space-y-1.5 sm:border-l sm:border-slate-200 sm:pl-4">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">TREATMENT & TPA INFO</span>
              <p className="text-sm font-bold text-slate-900">{invoice.doctorName}</p>
              <div className="space-y-1 text-slate-600">
                <p><span className="font-medium text-slate-500">Category:</span> {invoice.category}</p>
                <p><span className="font-medium text-slate-500">Payor/TPA:</span> <span className="font-semibold text-slate-800">{invoice.insuranceProvider}</span></p>
                {invoice.claimNumber !== 'N/A' && (
                  <p><span className="font-medium text-slate-500">Claim Ref:</span> <span className="font-mono text-purple-700 font-semibold">{invoice.claimNumber}</span></p>
                )}
              </div>
            </div>
          </div>

          {/* Itemized Table */}
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100/80 font-bold text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3.5 w-12 text-center">#</th>
                  <th className="py-2.5 px-3.5">Particulars / Service Description</th>
                  <th className="py-2.5 px-3.5 text-center w-16">Qty</th>
                  <th className="py-2.5 px-3.5 text-right w-24">Rate (₹)</th>
                  <th className="py-2.5 px-3.5 text-right w-28">Amount (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {invoice.items.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50">
                    <td className="py-2.5 px-3.5 text-center text-slate-400 font-mono">{idx + 1}</td>
                    <td className="py-2.5 px-3.5 font-medium text-slate-800">{item.desc}</td>
                    <td className="py-2.5 px-3.5 text-center text-slate-600">{item.qty}</td>
                    <td className="py-2.5 px-3.5 text-right font-mono text-slate-600">₹{item.rate.toLocaleString('en-IN')}</td>
                    <td className="py-2.5 px-3.5 text-right font-mono font-semibold text-slate-900">₹{item.amount.toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals & Calculations Section */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-6 pt-2">
            
            {/* Notes & Payment mode */}
            <div className="max-w-xs space-y-2 text-xs">
              <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-100 text-emerald-950">
                <div className="flex items-center gap-1.5 font-bold text-emerald-800 mb-1">
                  <CreditCard className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Payment Settlement</span>
                </div>
                <p><span className="font-semibold">Mode:</span> {invoice.paymentMode}</p>
                {invoice.tpaApprovalStatus !== 'N/A' && (
                  <p className="mt-1 text-[11px] text-emerald-700 font-medium">
                    <span className="font-bold">TPA Status:</span> {invoice.tpaApprovalStatus}
                  </p>
                )}
              </div>
              <p className="text-[11px] text-slate-500 italic">
                Note: {invoice.notes}
              </p>
            </div>

            {/* Calculations Box */}
            <div className="w-full sm:w-72 bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs font-medium">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono">₹{invoice.subtotal.toLocaleString('en-IN')}</span>
              </div>
              {invoice.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Hospital Discount</span>
                  <span className="font-mono">-₹{invoice.discount.toLocaleString('en-IN')}</span>
                </div>
              )}
              {invoice.tax > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>GST / Hospital Surcharge (5%)</span>
                  <span className="font-mono">+₹{invoice.tax.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="border-t border-slate-200 pt-2 flex justify-between text-sm font-extrabold text-slate-900">
                <span>Total Net Bill</span>
                <span className="font-mono text-slate-900">₹{invoice.total.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-emerald-700 pt-1 font-semibold">
                <span>Paid / Settled</span>
                <span className="font-mono">₹{invoice.paidAmount.toLocaleString('en-IN')}</span>
              </div>
              {invoice.balance > 0 && (
                <div className="border-t border-rose-200 pt-1.5 flex justify-between text-sm font-bold text-rose-600">
                  <span>Balance Due</span>
                  <span className="font-mono">₹{invoice.balance.toLocaleString('en-IN')}</span>
                </div>
              )}
            </div>
          </div>

          {/* Footer Terms & Stamp */}
          <div className="flex items-center justify-between pt-6 border-t border-slate-200 text-[10.5px] text-slate-400">
            <div className="space-y-0.5">
              <p>1. Computer-generated invoice; requires no physical signature.</p>
              <p>2. Keep this receipt for insurance reimbursement & tax claims under Sec 80D.</p>
              <p>3. Queries? Contact Hospital Billing Desk at billing@zoheaca.com</p>
            </div>
            <div className="text-right">
              <div className="w-24 h-10 border border-dashed border-emerald-300 rounded bg-emerald-50/40 flex items-center justify-center text-[10px] text-emerald-700 font-bold uppercase tracking-wider">
                Authorized Seal
              </div>
              <p className="mt-1 text-[10px] text-slate-400">Zoheaca Accounts Desk</p>
            </div>
          </div>

        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-3.5">
          <div className="text-xs text-slate-500">
            Status: <span className="font-bold text-slate-800">{invoice.status}</span>
          </div>
          <div className="flex items-center gap-2.5">
            {invoice.balance > 0 && (
              <button
                onClick={() => {
                  onClose();
                  if (onRecordPayment) onRecordPayment(invoice);
                }}
                className="px-4 py-2 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white text-xs font-bold shadow-sm hover:shadow-md transition active:scale-[0.98]"
              >
                Record Payment (₹{invoice.balance.toLocaleString('en-IN')})
              </button>
            )}
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold transition"
            >
              Close
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
