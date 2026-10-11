import React, { useEffect, useState } from 'react';
import { X, Bed as BedIcon, AlertCircle } from 'lucide-react';
import { listHospitalWards, listHospitalPatients, admitHospitalPatient } from '../../../api/hospital';

export default function AllocateBedModal({ isOpen, onClose, onAllocated }) {
  const [wards, setWards] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [selectedWardId, setSelectedWardId] = useState('');
  const [selectedBedId, setSelectedBedId] = useState('');
  const [patientId, setPatientId] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    setLoadError(null);
    Promise.all([listHospitalWards(), listHospitalPatients()])
      .then(([wardList, patientList]) => {
        setWards(wardList || []);
        setPatients(patientList || []);
        if (wardList?.length) setSelectedWardId(wardList[0]._id);
      })
      .catch((err) => setLoadError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.'))
      .finally(() => setLoading(false));
  }, [isOpen]);

  if (!isOpen) return null;

  const selectedWard = wards.find((w) => w._id === selectedWardId);
  const availableBeds = (selectedWard?.beds || []).filter((b) => b.status !== 'maintenance');

  const handleAllocate = async (e) => {
    e.preventDefault();
    if (!patientId || !selectedBedId) {
      setError('Select a patient and a bed.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const admission = await admitHospitalPatient({
        patientId, wardId: selectedWardId, bedId: selectedBedId, reason,
      });
      onAllocated?.(admission);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not admit this patient. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="flex w-full max-w-xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <BedIcon className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Admit &amp; Allocate Bed</h3>
              <p className="text-[11px] text-slate-500">Real ward occupancy &amp; patient admission</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X className="h-4 w-4" />
          </button>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading wards and patients…</div>
        ) : loadError ? (
          <div className="p-8 text-center text-xs text-rose-600">{loadError}</div>
        ) : (
          <form onSubmit={handleAllocate} className="p-5 space-y-4 text-xs">
            <div>
              <label className="block text-slate-700 font-semibold mb-1.5">Patient *</label>
              <select
                required
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-emerald-500 focus:outline-none"
              >
                <option value="">Select a patient with a real appointment at this facility…</option>
                {patients.map((p) => (
                  <option key={p._id} value={p._id}>{p.name} — {p.email}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1.5">Ward *</label>
              {wards.length === 0 ? (
                <p className="text-slate-500 flex items-center gap-1.5"><AlertCircle className="h-3.5 w-3.5" /> No wards created yet.</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {wards.map((w) => (
                    <button
                      key={w._id}
                      type="button"
                      onClick={() => { setSelectedWardId(w._id); setSelectedBedId(''); }}
                      className={`flex flex-col p-2.5 rounded-lg border text-left transition-all ${
                        selectedWardId === w._id
                          ? 'border-emerald-600 bg-emerald-50/70 text-emerald-900 ring-1 ring-emerald-600'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <span className="font-semibold text-xs leading-snug">{w.name}</span>
                      <span className="text-[10px] text-slate-500 mt-1">{w.beds.length} bed{w.beds.length === 1 ? '' : 's'}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1.5">Bed *</label>
              {availableBeds.length === 0 ? (
                <p className="text-slate-500">No beds available in this ward.</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-40 overflow-y-auto p-1">
                  {availableBeds.map((b) => (
                    <div
                      key={b._id}
                      onClick={() => setSelectedBedId(b._id)}
                      className={`flex items-center gap-1.5 p-2.5 rounded-lg border cursor-pointer transition-all ${
                        selectedBedId === b._id ? 'border-emerald-600 bg-emerald-50/80 ring-1 ring-emerald-600' : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <BedIcon className={`h-3.5 w-3.5 ${selectedBedId === b._id ? 'text-emerald-600' : 'text-slate-400'}`} />
                      <span className="font-bold text-slate-900 text-xs">{b.bedNumber}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1">Reason for admission</label>
              <textarea
                rows={2}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            {error && <p className="text-rose-600 font-medium">{error}</p>}

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="rounded-lg border border-slate-200 px-3.5 py-1.5 font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !selectedBedId || !patientId}
                className="rounded-lg bg-emerald-600 px-4 py-1.5 font-semibold text-white hover:bg-emerald-700 shadow-xs disabled:opacity-50"
              >
                {submitting ? 'Admitting…' : 'Confirm Admission'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
