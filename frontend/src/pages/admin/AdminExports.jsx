import React, { useState } from 'react';
import AdminLayout from './AdminLayout';
import AdminEmptyState from './components/AdminEmptyState';
import { DownloadCloud, Users, Calendar, Download, CheckCircle2, AlertCircle } from 'lucide-react';
import { downloadUsersCsv, downloadAppointmentsCsv } from '../../api/adminPg';

// Real, synchronous exports over data the admin can already see elsewhere —
// GET /admin/exports/users.csv and /admin/exports/appointments.csv, both
// querying live Postgres on demand. There's no export-job queue or
// generated-artifact history here on purpose: no such model exists, and a
// list of "ready files" that never really finished generating would be
// exactly the fabricated job-history this phase's rules forbid. NABH
// clinical-compliance and GST/financial-ledger exports (the old page's
// other two cards) have no real data source in this schema at all — that's
// a genuine Phase 2+ decision, not something to fake here.
function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function AdminExports() {
  const [busy, setBusy] = useState(null);
  const [toastMsg, setToastMsg] = useState(null);
  const [error, setError] = useState('');

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const runExport = async (key, downloadFn, filename) => {
    setBusy(key);
    setError('');
    try {
      const blob = await downloadFn();
      triggerDownload(blob, filename);
      showToast(`${filename} downloaded.`);
    } catch (err) {
      setError(err.response?.data?.message || 'Export failed. Please try again.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <AdminLayout activeTitle="Export Centre">
      {toastMsg && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-white text-xs font-semibold shadow-2xl animate-in slide-in-from-top-4 duration-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      <div className="space-y-3 pb-8">
        <div className="flex items-center gap-3 p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 border border-amber-100 shadow-2xs">
            <DownloadCloud className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">Export Centre</h1>
            <p className="text-[11px] text-slate-500">Real, on-demand CSV exports of live platform data — generated fresh each time, no job queue.</p>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4" /> {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-amber-700 font-bold text-xs mb-1">
                <Users className="h-4 w-4" />
                <span>Users Export</span>
              </div>
              <p className="text-xs text-slate-600 mt-1">Every real account — name, email, phone, role, status, join date.</p>
            </div>
            <button
              onClick={() => runExport('users', downloadUsersCsv, `users-export-${Date.now()}.csv`)}
              disabled={busy === 'users'}
              className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-amber-600 hover:text-white transition-all disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{busy === 'users' ? 'Generating…' : 'Download CSV'}</span>
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-blue-700 font-bold text-xs mb-1">
                <Calendar className="h-4 w-4" />
                <span>Appointments Export</span>
              </div>
              <p className="text-xs text-slate-600 mt-1">Every real appointment — date, status, type, patient, doctor, facility.</p>
            </div>
            <button
              onClick={() => runExport('appointments', downloadAppointmentsCsv, `appointments-export-${Date.now()}.csv`)}
              disabled={busy === 'appointments'}
              className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-amber-600 hover:text-white transition-all disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{busy === 'appointments' ? 'Generating…' : 'Download CSV'}</span>
            </button>
          </div>
        </div>

        <AdminEmptyState
          icon={DownloadCloud}
          title="NABH, GST, and audit-log exports aren't available yet"
          description="These need either a dedicated compliance/financial data model that doesn't exist yet, or a decision on export scope — not something to fabricate as a fake generated file."
        />
      </div>
    </AdminLayout>
  );
}
