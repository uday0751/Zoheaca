import React, { useState, useEffect, useMemo } from 'react';
import { X, Building2 } from 'lucide-react';
import { listHospitalDoctors, listHospitalPatients, listHospitalWards, admitHospitalPatient } from '../../../api/hospital';

export default function AdmitPatientModal({ isOpen, onClose, onPatientAdmitted }) {
  const [patients, setPatients] = useState([]);
  const [patientId, setPatientId] = useState('');
  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState('');
  const [wards, setWards] = useState([]);
  const [wardId, setWardId] = useState('');
  const [bedId, setBedId] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    Promise.all([listHospitalPatients(), listHospitalDoctors(), listHospitalWards()])
      .then(([patientList, doctorList, wardList]) => {
        if (cancelled) return;
        setPatients(patientList || []);
        setDoctors(doctorList || []);
        setWards(wardList || []);
        if (patientList?.length) setPatientId((prev) => prev || patientList[0]._id);
        if (doctorList?.length) setDoctorId((prev) => prev || doctorList[0].user?._id || '');
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [isOpen]);

  const selectedWard = useMemo(() => wards.find((w) => w._id === wardId), [wards, wardId]);
  const availableBeds = useMemo(
    () => (selectedWard?.beds || []).filter((b) => b.status === 'available'),
    [selectedWard],
  );

  useEffect(() => {
    setBedId('');
  }, [wardId]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!patientId) {
      setError('Select a patient to admit.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const admission = await admitHospitalPatient({
        patientId,
        doctorId: doctorId || undefined,
        wardId: wardId || undefined,
        bedId: bedId || undefined,
        reason,
      });
      if (onPatientAdmitted) onPatientAdmitted(admission);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not admit this patient. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="flex w-full max-w-lg flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <Building2 className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Admit Patient to Inpatient Care</h3>
              <p className="text-[11px] text-slate-500">Assign ward, bed, and admitting clinician</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X className="h-4 w-4" />
          </button>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading patients, doctors, and wards…</div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
            <div className="space-y-3">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Patient *</label>
                <select
                  required
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-emerald-500 focus:outline-none"
                >
                  {patients.length === 0 ? (
                    <option value="">No patients on file yet</option>
                  ) : (
                    patients.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name} — {p.email}
                      </option>
                    ))
                  )}
                </select>
                <p className="mt-1 text-[10px] text-slate-400">
                  Only patients with a real appointment at this organization can be admitted.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Admitting Clinician</label>
                  <select
                    value={doctorId}
                    onChange={(e) => setDoctorId(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="">Unassigned</option>
                    {doctors.map((d) => (
                      <option key={d._id} value={d.user?._id}>
                        {d.user?.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Target Ward</label>
                  <select
                    value={wardId}
                    onChange={(e) => setWardId(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="">No ward assigned yet</option>
                    {wards.map((w) => (
                      <option key={w._id} value={w._id}>
                        {w.name} ({(w.beds || []).filter((b) => b.status === 'available').length} free)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Bed</label>
                <select
                  value={bedId}
                  onChange={(e) => setBedId(e.target.value)}
                  disabled={!wardId}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-emerald-500 focus:outline-none disabled:opacity-50"
                >
                  <option value="">
                    {wardId ? (availableBeds.length ? 'No bed assigned yet' : 'No beds available in this ward') : 'Select a ward first'}
                  </option>
                  {availableBeds.map((b) => (
                    <option key={b._id} value={b._id}>
                      Bed {b.bedNumber}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Reason for Admission</label>
                <textarea
                  rows={2}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Suspected appendicitis, pre-operative observation"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {error && (
                <p className="text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">{error}</p>
              )}
            </div>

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
                disabled={submitting || !patientId}
                className="rounded-lg bg-emerald-600 px-4 py-1.5 font-semibold text-white hover:bg-emerald-700 shadow-xs disabled:opacity-60"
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
