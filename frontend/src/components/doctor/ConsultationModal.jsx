import React, { useState } from 'react';
import { useSelector } from 'react-redux';
import {
  X, User, Calendar, Clock, Video, MapPin, FileText, Activity,
  Stethoscope, Pill, Plus, Trash2, CheckCircle2, ShieldAlert, FilePlus
} from 'lucide-react';
import { saveConsultation } from '../../api/appointments';

export default function ConsultationModal({ isOpen, onClose, patientData }) {
  const { user } = useSelector((state) => state.auth);
  if (!isOpen || !patientData) return null;

  const appointmentId = patientData._id || patientData.id;

  const [activeTab, setActiveTab] = useState('clinical'); // clinical, vitals, rx
  const [vitals, setVitals] = useState({ bp: '', hr: '', temp: '', spo2: '', weight: '' });
  const [clinicalNotes, setClinicalNotes] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [medications, setMedications] = useState([]);
  const [newDrug, setNewDrug] = useState('');
  const [newDose, setNewDose] = useState('1 tab');
  const [newFreq, setNewFreq] = useState('Twice daily');
  const [newDuration, setNewDuration] = useState('5 days');
  const [isCompleted, setIsCompleted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleAddMedication = () => {
    if (!newDrug.trim()) return;
    setMedications([
      ...medications,
      { drug: newDrug, dose: newDose, freq: newFreq, duration: newDuration }
    ]);
    setNewDrug('');
  };

  const handleRemoveMedication = (index) => {
    setMedications(medications.filter((_, i) => i !== index));
  };

  const handleComplete = async () => {
    if (!appointmentId) {
      setError('No appointment is linked to this consultation — cannot save.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await saveConsultation(appointmentId, {
        diagnosis,
        precautions: '',
        summary: clinicalNotes,
        medicines: medications.map((m) => ({ name: m.drug, dosage: m.dose, frequency: m.freq, duration: m.duration })),
      });
      setIsCompleted(true);
      setTimeout(() => {
        onClose();
        setIsCompleted(false);
      }, 1200);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save this consultation. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        {/* Top Clinical Workstation Bar */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-600/30 text-emerald-400 font-bold">
              {patientData.name?.charAt(0) || 'P'}
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">{patientData.name}</h2>
              <p className="text-xs text-slate-400 flex items-center gap-2">
                <span className="flex items-center gap-1">
                  {patientData.type === 'Video Consultation' ? (
                    <Video className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <MapPin className="h-3 w-3 text-emerald-400" />
                  )}
                  {patientData.type}
                </span>
                <span>•</span>
                <span className="text-emerald-300 font-medium">{patientData.time}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400 border border-emerald-500/20">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
              Live Consultation
            </span>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-6">
          <button
            onClick={() => setActiveTab('clinical')}
            className={`flex items-center gap-2 border-b-2 py-3 px-4 text-xs font-semibold transition-colors ${
              activeTab === 'clinical'
                ? 'border-emerald-600 text-emerald-600 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Stethoscope className="h-4 w-4" />
            Clinical Notes & Diagnosis
          </button>
          <button
            onClick={() => setActiveTab('vitals')}
            className={`flex items-center gap-2 border-b-2 py-3 px-4 text-xs font-semibold transition-colors ${
              activeTab === 'vitals'
                ? 'border-emerald-600 text-emerald-600 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Activity className="h-4 w-4" />
            Patient Vitals
          </button>
          <button
            onClick={() => setActiveTab('rx')}
            className={`flex items-center gap-2 border-b-2 py-3 px-4 text-xs font-semibold transition-colors ${
              activeTab === 'rx'
                ? 'border-emerald-600 text-emerald-600 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Pill className="h-4 w-4" />
            Prescription ({medications.length})
          </button>
        </div>

        {/* Workspace Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {isCompleted ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <CheckCircle2 className="h-16 w-16 text-emerald-600 animate-bounce mb-3" />
              <h3 className="text-lg font-bold text-slate-900">Consultation Completed & Saved!</h3>
              <p className="text-xs text-slate-500 mt-1">E-Prescription & Consultation summary sent to patient portal.</p>
            </div>
          ) : (
            <>
              {activeTab === 'clinical' && (
                <div className="space-y-5">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                      Provisional / Final Diagnosis
                    </label>
                    <input
                      type="text"
                      value={diagnosis}
                      onChange={(e) => setDiagnosis(e.target.value)}
                      placeholder="e.g. Acne Vulgaris (Grade II), Atopic Dermatitis"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                      Clinical Notes & Subjective Findings
                    </label>
                    <textarea
                      rows={5}
                      value={clinicalNotes}
                      onChange={(e) => setClinicalNotes(e.target.value)}
                      placeholder="Enter chief complaints, onset, duration, examination findings, and treatment plan..."
                      className="w-full rounded-lg border border-slate-300 p-3.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                    />
                  </div>

                </div>
              )}

              {activeTab === 'vitals' && (
                <div className="space-y-4">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-600">Recorded Vitals for Today</h4>
                  <p className="text-[11px] text-slate-400">Vitals are scratch notes for this visit — they aren't saved to the patient's record yet.</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                      <span className="text-xs text-slate-500">Blood Pressure</span>
                      <input
                        type="text"
                        value={vitals.bp}
                        onChange={(e) => setVitals({ ...vitals, bp: e.target.value })}
                        placeholder="e.g. 120/80"
                        className="mt-1 font-mono text-base font-bold text-slate-900 bg-transparent focus:outline-none border-b border-emerald-400 placeholder:text-slate-300 placeholder:font-normal"
                      />
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                      <span className="text-xs text-slate-500">Heart Rate</span>
                      <input
                        type="text"
                        value={vitals.hr}
                        onChange={(e) => setVitals({ ...vitals, hr: e.target.value })}
                        placeholder="e.g. 72 bpm"
                        className="mt-1 font-mono text-base font-bold text-slate-900 bg-transparent focus:outline-none border-b border-emerald-400 placeholder:text-slate-300 placeholder:font-normal"
                      />
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                      <span className="text-xs text-slate-500">Body Temperature</span>
                      <input
                        type="text"
                        value={vitals.temp}
                        onChange={(e) => setVitals({ ...vitals, temp: e.target.value })}
                        placeholder="e.g. 98.6 °F"
                        className="mt-1 font-mono text-base font-bold text-slate-900 bg-transparent focus:outline-none border-b border-emerald-400 placeholder:text-slate-300 placeholder:font-normal"
                      />
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                      <span className="text-xs text-slate-500">Oxygen Saturation (SpO2)</span>
                      <input
                        type="text"
                        value={vitals.spo2}
                        onChange={(e) => setVitals({ ...vitals, spo2: e.target.value })}
                        placeholder="e.g. 99%"
                        className="mt-1 font-mono text-base font-bold text-slate-900 bg-transparent focus:outline-none border-b border-emerald-400 placeholder:text-slate-300 placeholder:font-normal"
                      />
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                      <span className="text-xs text-slate-500">Weight</span>
                      <input
                        type="text"
                        value={vitals.weight}
                        onChange={(e) => setVitals({ ...vitals, weight: e.target.value })}
                        placeholder="e.g. 68 kg"
                        className="mt-1 font-mono text-base font-bold text-slate-900 bg-transparent focus:outline-none border-b border-emerald-400 placeholder:text-slate-300 placeholder:font-normal"
                      />
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'rx' && (
                <div className="space-y-4">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-600">Prescribed Medications</h4>
                  
                  {/* List */}
                  <div className="space-y-2">
                    {medications.map((m, idx) => (
                      <div key={idx} className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                        <div className="space-y-0.5">
                          <p className="font-semibold text-slate-900 text-sm">{m.drug}</p>
                          <p className="text-slate-500">{m.dose} • {m.freq} • {m.duration}</p>
                        </div>
                        <button
                          onClick={() => handleRemoveMedication(idx)}
                          className="text-slate-400 hover:text-red-600 p-1 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Add New Drug Box */}
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
                    <p className="text-xs font-semibold text-slate-700">Add New Medication</p>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                      <input
                        type="text"
                        placeholder="Drug name (e.g. Tab. Azithromycin 500mg)"
                        value={newDrug}
                        onChange={(e) => setNewDrug(e.target.value)}
                        className="sm:col-span-2 rounded border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Dosage (e.g. 1 tab)"
                        value={newDose}
                        onChange={(e) => setNewDose(e.target.value)}
                        className="rounded border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Frequency (e.g. Twice daily)"
                        value={newFreq}
                        onChange={(e) => setNewFreq(e.target.value)}
                        className="rounded border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 bg-white"
                      />
                    </div>
                    <div className="flex justify-end">
                      <button
                        onClick={handleAddMedication}
                        className="inline-flex items-center gap-1 rounded bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Drug
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-3.5">
          <div className="text-xs text-slate-500">
            {error ? (
              <span className="text-red-600 font-medium">{error}</span>
            ) : (
              <>Attending Physician: <span className="font-semibold text-slate-800">{user?.name || 'You'}</span></>
            )}
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors disabled:opacity-50"
            >
              Close
            </button>
            <button
              onClick={handleComplete}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 transition-colors disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              {saving ? 'Saving…' : 'Complete & Sign Consultation'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
