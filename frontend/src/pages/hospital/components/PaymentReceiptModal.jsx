import React from 'react';
import {
  X,
  Printer,
  CheckCircle2,
  QrCode,
  Receipt,
} from 'lucide-react';

export default function PaymentReceiptModal({ transaction, isOpen, onClose }) {
  if (!isOpen || !transaction) return null;

  const isRefunded = transaction.status === 'Refunded';
  const isSettled = transaction.status === 'Settled';
  const isFailed = transaction.status === 'Failed';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs overflow-y-auto">
      <div className="flex w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-200 my-8">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${isRefunded ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-[#0FA87A]'}`}>
              {isRefunded ? <Receipt className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Official Payment Receipt</h3>
              <p className="text-[11px] text-slate-500 font-mono">{transaction.id} • {transaction.date}</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Paper Receipt View */}
        <div className="p-6 space-y-5 text-xs text-slate-800 bg-white max-h-[70vh] overflow-y-auto">
          
          {/* Hospital Header & Status */}
          <div className="text-center pb-4 border-b border-dashed border-slate-300 space-y-1">
            <div className="w-8 h-8 rounded-lg bg-[#0FA87A] flex items-center justify-center text-white font-black text-sm mx-auto shadow-xs">
              Z
            </div>
            <h2 className="text-sm font-extrabold text-slate-900">Payment Record</h2>
            <p className="text-[11px] text-slate-500">Razorpay Online Payment</p>
            <div className="pt-2">
              <span
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold ${
                  isRefunded
                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                    : isFailed
                    ? 'bg-amber-50 text-amber-700 border border-amber-200'
                    : isSettled
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-slate-100 text-slate-600 border border-slate-200'
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${
                  isRefunded ? 'bg-rose-500' : isFailed ? 'bg-amber-500' : isSettled ? 'bg-emerald-500' : 'bg-slate-400'
                }`} />
                {isRefunded ? 'REFUND PROCESSED' : isFailed ? 'PAYMENT FAILED' : isSettled ? 'PAYMENT SUCCESSFUL & SETTLED' : 'PROCESSING'}
              </span>
            </div>
          </div>

          {/* Amount Display */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-center">
            <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Amount Paid</span>
            <div className={`text-2xl font-black font-mono mt-0.5 ${isRefunded ? 'text-rose-600' : 'text-slate-900'}`}>
              ₹{Math.abs(transaction.amount).toLocaleString('en-IN')}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">{transaction.paymentMethod}</p>
          </div>

          {/* Transaction Metadata Grid */}
          <div className="space-y-2 border-b border-slate-100 pb-4 text-slate-600">
            <div className="flex justify-between">
              <span className="text-slate-400">Patient Name:</span>
              <span className="font-bold text-slate-900">{transaction.patientName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Patient UHID:</span>
              <span className="font-mono text-slate-800">{transaction.uhid}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Linked Invoice #:</span>
              <span className="font-mono text-[#0FA87A] font-bold">{transaction.billNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Payment Category:</span>
              <span className="font-medium text-slate-800">{transaction.paymentType}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Counter / Terminal:</span>
              <span className="text-slate-800">{transaction.counter}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Cashier:</span>
              <span className="text-slate-800">{transaction.cashierName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Bank Ref / UTR:</span>
              <span className="font-mono text-[11px] text-purple-700 font-semibold">{transaction.utr}</span>
            </div>
          </div>

          {/* Remarks */}
          <div className="bg-slate-50/70 p-3 rounded-lg border border-slate-200 text-[11px] text-slate-600">
            <p className="font-semibold text-slate-700">Audit Remarks:</p>
            <p className="italic mt-0.5">{transaction.notes}</p>
          </div>

          {/* QR Verification Barcode */}
          <div className="flex items-center justify-between pt-1 border-t border-dashed border-slate-200 text-[10.5px] text-slate-400">
            <div className="space-y-0.5">
              <p>Scan to verify with Central Bank Gateway</p>
              <p className="font-mono text-[9px] text-slate-400">{transaction.id} • ZOHEACA-SECURE</p>
            </div>
            <div className="w-12 h-12 rounded border border-slate-200 bg-white flex items-center justify-center p-1">
              <QrCode className="w-full h-full text-slate-700" />
            </div>
          </div>

        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-xs transition"
          >
            <Printer className="h-3.5 w-3.5 text-slate-500" />
            <span>Print Slip</span>
          </button>
          <button
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold transition"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}
