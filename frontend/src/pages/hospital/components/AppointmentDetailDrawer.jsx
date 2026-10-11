import React from 'react';
import { X, Calendar, Clock, User, Stethoscope, Phone, CheckCircle2, AlertCircle, Ban, RefreshCw } from 'lucide-react';

export default function AppointmentDetailDrawer({ appointment, isOpen, onClose, onUpdateStatus }) {
  if (!isOpen || !appointment) return null;

  const handleAction = (newStatus) => {
    if (onUpdateStatus) onUpdateStatus(appointment.id, newStatus);
    onClose();
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Confirmed':
        return <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span> Confirmed</span>;
      case 'Waiting':
        return <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 border border-amber-200"><span className="h-1.5 w-1.5 rounded-full bg-amber-500"></span> In Queue</span>;
      case 'Completed':
        return <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 border border-slate-200">Completed</span>;
      case 'Cancelled':
        return <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700 border border-red-200">Cancelled</span>;
      default:
        return <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">{status}</span>;
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity" onClick={onClose} />

      <div className="fixed inset-y-0 right-0 flex max-w-full pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl border-l border-slate-200 flex flex-col animate-in slide-in-from-right duration-200">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 bg-slate-50/70">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900">Appointment Details</h3>
                {getStatusBadge(appointment.status)}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">Token: {appointment.tokenNumber} • Case ID: {appointment.id}</p>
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
            {/* Patient Header Card */}
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5">
              <img
                src={appointment.patient.avatar}
                alt={appointment.patient.name}
                className="h-12 w-12 rounded-full object-cover border border-slate-200"
              />
              <div className="min-w-0 flex-1">
                <h4 className="text-sm font-bold text-slate-900">{appointment.patient.name}</h4>
                <p className="text-slate-500">
                  {appointment.patient.age} yrs • {appointment.patient.gender} • Blood: {appointment.patient.bloodGroup || 'O+'}
                </p>
                <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500">
                  <span>MRN: <strong className="text-slate-700">{appointment.patient.mrn}</strong></span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Phone className="h-3 w-3 text-slate-400" /> {appointment.patient.phone}
                  </span>
                </div>
              </div>
            </div>

            {/* Clinician Card */}
            <div className="rounded-xl border border-slate-200 p-3.5 space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Assigned Clinician</p>
              <div className="flex items-center gap-3">
                <img
                  src={appointment.doctor.avatar}
                  alt={appointment.doctor.name}
                  className="h-10 w-10 rounded-full object-cover border border-slate-200"
                />
                <div>
                  <p className="font-bold text-slate-900 text-xs">{appointment.doctor.name}</p>
                  <p className="text-slate-500">{appointment.department} Department</p>
                  <p className="text-[11px] text-emerald-600 font-medium">Room: {appointment.room}</p>
                </div>
              </div>
            </div>

            {/* Schedule & Consultation Specs */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200 p-3 bg-white">
                <span className="text-[10px] font-bold uppercase text-slate-400">Scheduled Time</span>
                <p className="mt-1 font-bold text-slate-900 text-sm flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-emerald-600" /> {appointment.time}
                </p>
                <span className="text-[10px] text-slate-500">Today (27 Aug 2026)</span>
              </div>

              <div className="rounded-xl border border-slate-200 p-3 bg-white">
                <span className="text-[10px] font-bold uppercase text-slate-400">Consultation Type</span>
                <p className="mt-1 font-bold text-slate-900 text-sm">
                  {appointment.type}
                </p>
                <span className="text-[10px] text-slate-500">OPD Consultation</span>
              </div>
            </div>

            {/* Clinical Reason */}
            <div className="rounded-xl border border-slate-200 p-3.5 bg-slate-50/50 space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Presenting Symptoms / Chief Complaint</span>
              <p className="text-slate-700 leading-relaxed">{appointment.symptoms}</p>
            </div>

            {/* Financial Status */}
            <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 bg-white">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400">Consultation Fee</span>
                <p className="text-base font-bold text-slate-900">{appointment.fee}</p>
              </div>
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
                {appointment.paymentStatus}
              </span>
            </div>
          </div>

          {/* Action Footer */}
          <div className="border-t border-slate-200 p-4 bg-slate-50 flex items-center justify-between gap-2">
            <button
              onClick={() => handleAction('Cancelled')}
              className="flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors"
            >
              <Ban className="h-3.5 w-3.5" /> Cancel
            </button>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleAction('Waiting')}
                className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-white transition-colors"
              >
                <RefreshCw className="h-3 w-3" /> Queue Triage
              </button>
              <button
                onClick={() => handleAction('Completed')}
                className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 shadow-xs transition-colors"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Mark Completed
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
