import React, { useState, useEffect } from 'react';
import { X, CalendarPlus } from 'lucide-react';
import { listHospitalDoctors, listHospitalDepartments } from '../../../api/hospital';

export default function BookAppointmentModal({ isOpen, onClose }) {
  const [patientName, setPatientName] = useState('Rahul Sharma');
  const [department, setDepartment] = useState('');
  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [doctorsLoading, setDoctorsLoading] = useState(true);
  const [doctor, setDoctor] = useState('');
  const [time, setTime] = useState('11:45 AM');
  const [type, setType] = useState('In-person');
  const [notes, setNotes] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setDoctorsLoading(true);
    listHospitalDoctors()
      .then((list) => {
        if (cancelled) return;
        setDoctors(list || []);
        if (list?.length) setDoctor((prev) => prev || list[0].user?.name || '');
      })
      .catch(() => { if (!cancelled) setDoctors([]); })
      .finally(() => { if (!cancelled) setDoctorsLoading(false); });
    listHospitalDepartments()
      .then((list) => {
        if (cancelled) return;
        const active = (list || []).filter((d) => d.active);
        setDepartments(active);
        if (active.length) setDepartment((prev) => prev || active[0].name);
      })
      .catch(() => { if (!cancelled) setDepartments([]); });
    return () => { cancelled = true; };
  }, [isOpen]);

  if (!isOpen) return null;

  // PostgreSQL appointments are always patient-initiated by claiming a
  // specific open slot (see bookAppointment in
  // backend/src/pg/controllers/appointmentController.js) — there is no
  // endpoint for hospital staff to book on a patient's behalf, matching
  // the same honest limitation already established in
  // HospitalAppointments.jsx's handleNewBooking. Say so plainly instead
  // of fabricating a confirmed appointment.
  const handleSubmit = (e) => {
    e.preventDefault();
    setSuccess(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="flex w-full max-w-lg flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <CalendarPlus className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Schedule New Appointment</h3>
              <p className="text-[11px] text-slate-500">Book OPD token or tele-consultation</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X className="h-4 w-4" />
          </button>
        </div>

        {success ? (
          <div className="flex flex-col items-center justify-center p-8 text-center space-y-3">
            <CalendarPlus className="h-10 w-10 text-slate-300" />
            <h4 className="text-base font-bold text-slate-900">Not supported yet</h4>
            <p className="text-xs text-slate-500 max-w-sm">
              Appointments are booked by patients through their own portal, by claiming an open slot — there's no staff-side booking flow yet. Ask the patient to book directly, or assign them from an existing pending request.
            </p>
            <button
              onClick={onClose}
              className="mt-2 rounded-lg border border-slate-200 px-4 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
            <div className="space-y-3">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Patient Name / MRN *</label>
                <input
                  type="text"
                  required
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="Select or enter patient name"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Department *</label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-emerald-500 focus:outline-none"
                  >
                    {departments.length === 0 ? (
                      <option value="">No departments configured</option>
                    ) : (
                      departments.map((d) => (
                        <option key={d._id} value={d.name}>
                          {d.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Attending Clinician *</label>
                  <select
                    value={doctor}
                    onChange={(e) => setDoctor(e.target.value)}
                    disabled={doctorsLoading}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-emerald-500 focus:outline-none disabled:opacity-60"
                  >
                    {doctorsLoading ? (
                      <option>Loading doctors…</option>
                    ) : doctors.length === 0 ? (
                      <option>No doctors available</option>
                    ) : (
                      doctors.map((d) => (
                        <option key={d._id} value={d.user?.name}>
                          {d.user?.name} ({d.specialty || 'General'})
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Time Slot *</label>
                  <select
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-emerald-500 focus:outline-none"
                  >
                    {['09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:45 AM', '02:00 PM', '02:30 PM', '03:15 PM'].map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Consultation Mode *</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-emerald-500 focus:outline-none"
                  >
                    <option>In-person</option>
                    <option>Video</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Clinical Reason / Notes</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Follow-up consultation for test results"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-200 px-3.5 py-1.5 font-medium text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-emerald-600 px-4 py-1.5 font-semibold text-white hover:bg-emerald-700 shadow-xs"
              >
                Confirm Appointment
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
