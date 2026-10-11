import React from 'react';
import { X, User, Phone, Mail, Activity, Heart, Thermometer, Shield, Calendar, FileText } from 'lucide-react';

export default function PatientDetailDrawer({ patient, isOpen, onClose }) {
  if (!isOpen || !patient) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity" onClick={onClose} />

      <div className="fixed inset-y-0 right-0 flex max-w-full pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl border-l border-slate-200 flex flex-col animate-in slide-in-from-right duration-200">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 bg-slate-50/70">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900">Patient Electronic Health Profile</h3>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">MRN: <strong className="text-slate-800">{patient.mrn}</strong></p>
            </div>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
            {/* Patient Identity */}
            <div className="flex items-start gap-3.5 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <img
                src={patient.avatar}
                alt={patient.name}
                className="h-14 w-14 rounded-full object-cover border-2 border-white shadow-xs"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <h4 className="text-base font-bold text-slate-900">{patient.name}</h4>
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200">
                    {patient.status}
                  </span>
                </div>
                <p className="text-slate-600 mt-0.5">
                  {patient.age} yrs • {patient.gender} • Blood Group: <strong className="text-slate-900">{patient.bloodGroup}</strong>
                </p>
                <div className="mt-2 space-y-1 text-[11px] text-slate-500">
                  <div className="flex items-center gap-1.5">
                    <Phone className="h-3 w-3 text-slate-400" />
                    <span>{patient.phone}</span>
                  </div>
                  {patient.email && (
                    <div className="flex items-center gap-1.5">
                      <Mail className="h-3 w-3 text-slate-400" />
                      <span>{patient.email}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Current Vitals */}
            {patient.vitals && (
              <div className="rounded-xl border border-slate-200 p-4 space-y-2.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Latest Triage Vitals</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="rounded-lg bg-slate-50 p-2 text-center border border-slate-100">
                    <span className="text-[10px] text-slate-500 flex items-center justify-center gap-1">
                      <Heart className="h-3 w-3 text-red-500" /> Blood Pressure
                    </span>
                    <p className="font-bold text-slate-900 text-xs mt-1">{patient.vitals.bp}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2 text-center border border-slate-100">
                    <span className="text-[10px] text-slate-500 flex items-center justify-center gap-1">
                      <Activity className="h-3 w-3 text-emerald-500" /> Pulse
                    </span>
                    <p className="font-bold text-slate-900 text-xs mt-1">{patient.vitals.pulse}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2 text-center border border-slate-100">
                    <span className="text-[10px] text-slate-500 flex items-center justify-center gap-1">
                      <Thermometer className="h-3 w-3 text-amber-500" /> Temp
                    </span>
                    <p className="font-bold text-slate-900 text-xs mt-1">{patient.vitals.temp}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2 text-center border border-slate-100">
                    <span className="text-[10px] text-slate-500">SpO2</span>
                    <p className="font-bold text-slate-900 text-xs mt-1">{patient.vitals.spo2}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Active Diagnosis & Clinical History */}
            <div className="rounded-xl border border-slate-200 p-4 space-y-2 bg-slate-50/40">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Active Clinical Assessment</span>
              <p className="font-semibold text-slate-900 text-xs">{patient.diagnosis}</p>
              <p className="text-[11px] text-slate-500">Intake registered by: {patient.registeredBy}</p>
            </div>

            {/* Insurance Policy */}
            {patient.insurance && (
              <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-3.5 bg-white">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 flex-shrink-0">
                  <Shield className="h-4 w-4" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400">Insurance &amp; TPA Coverage</span>
                  <p className="font-semibold text-slate-900 text-xs">{patient.insurance}</p>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-slate-200 p-4 bg-slate-50 flex items-center justify-end gap-2">
            <button
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-white transition-colors"
            >
              Close Profile
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
