import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Calendar, ArrowRight } from 'lucide-react';
import { getPatientDetail } from '../../api/patients';

function formatDate(dateStr) {
  if (!dateStr) return null;
  const d = new Date(`${dateStr}T00:00:00`);
  return Number.isNaN(d.getTime()) ? dateStr : d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function PatientQuickViewModal({ isOpen, onClose, patient }) {
  const navigate = useNavigate();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isOpen || !patient) {
      setDetail(null);
      setError(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    getPatientDetail(patient.id)
      .then((data) => { if (!cancelled) setDetail(data); })
      .catch((err) => { if (!cancelled) setError(err.response?.data?.message || 'Could not load this patient’s record.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [isOpen, patient]);

  if (!isOpen || !patient) return null;

  const profilePatient = detail?.patient || patient;
  const recentVisits = (detail?.appointments || [])
    .filter((a) => a.date)
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 2);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-600 text-white font-bold text-base shadow-sm">
              {patient.name?.charAt(0) || 'P'}
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">{patient.name}</h3>
              <p className="text-xs text-slate-500">
                {profilePatient.gender ? `${profilePatient.gender} • ` : ''}
                {patient.totalAppointments || 0} appointment{patient.totalAppointments === 1 ? '' : 's'} on file
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs text-slate-700">
          {loading ? (
            <p className="py-8 text-center text-slate-500">Loading patient record…</p>
          ) : error ? (
            <p className="py-8 text-center text-rose-600">{error}</p>
          ) : (
            <>
              {/* Quick Contact & Details */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div>
                  <span className="text-[11px] text-slate-400 uppercase font-semibold">Phone</span>
                  <p className="font-medium text-slate-900 mt-0.5">{patient.phone || 'Not on file'}</p>
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 uppercase font-semibold">Email</span>
                  <p className="font-medium text-slate-900 mt-0.5">{patient.email || 'Not on file'}</p>
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 uppercase font-semibold">Blood Group</span>
                  <p className="font-medium text-emerald-700 mt-0.5 font-bold">{profilePatient.bloodGroup || 'Not on file'}</p>
                </div>
              </div>

              {/* Clinical Profile */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Medical Record Summary</h4>
                <div className="rounded-lg border border-slate-200 p-4 space-y-3">
                  <div className="flex justify-between border-b border-slate-100 pb-2">
                    <span className="text-slate-500">Date of Birth</span>
                    <span className="font-semibold text-slate-900">{formatDate(profilePatient.dob) || 'Not on file'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Last Visit</span>
                    <span className="font-semibold text-slate-900">{formatDate(patient.lastVisit) || 'No visits yet'}</span>
                  </div>
                </div>
              </div>

              {/* Visit History */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Recent Visits</h4>
                {recentVisits.length === 0 ? (
                  <p className="text-slate-500">No appointments on file yet.</p>
                ) : (
                  <div className="space-y-2">
                    {recentVisits.map((a) => (
                      <div key={a._id} className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-3">
                        <div className="flex items-center gap-3">
                          <Calendar className="h-4 w-4 text-emerald-600" />
                          <div>
                            <p className="font-semibold text-slate-900 capitalize">{a.type?.replace('_', ' ') || 'Appointment'}</p>
                            <p className="text-[11px] text-slate-500">{formatDate(a.date)} • {a.timeSlot}</p>
                          </div>
                        </div>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 capitalize">{a.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-3.5">
          <button
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            Close
          </button>
          <button
            onClick={() => { onClose(); navigate(`/doctor/patients/${patient.id}`); }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            Open Full Patient Record
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
