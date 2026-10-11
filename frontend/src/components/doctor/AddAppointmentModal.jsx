import React, { useState } from 'react';
import { X, Calendar, Clock, User, Video, MapPin, Check } from 'lucide-react';

export default function AddAppointmentModal({ isOpen, onClose, onAdd }) {
  if (!isOpen) return null;

  const [name, setName] = useState('');
  const [ageGender, setAgeGender] = useState('30 • Male');
  const [type, setType] = useState('Video Consultation');
  const [time, setTime] = useState('06:00 PM');
  const [condition, setCondition] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    const newAppt = {
      id: Date.now(),
      time,
      name,
      ageGender,
      condition: condition || 'General Skin Consultation',
      type,
      status: 'Confirmed',
    };
    if (onAdd) onAdd(newAppt);
    setSuccess(true);
    setTimeout(() => {
      onClose();
      setSuccess(false);
      setName('');
      setCondition('');
    }, 1000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-150 text-xs">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
          <h3 className="text-base font-bold text-slate-900">+ Add New Appointment</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {success ? (
            <div className="py-6 text-center space-y-2">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <Check className="h-6 w-6" />
              </div>
              <h4 className="text-sm font-bold text-slate-900">Appointment Booked!</h4>
              <p className="text-slate-500">Added to today's clinical queue.</p>
            </div>
          ) : (
            <>
              <div>
                <label className="block font-semibold uppercase text-slate-500 mb-1">Patient Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Anish Malhotra"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-slate-900 focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold uppercase text-slate-500 mb-1">Age & Gender</label>
                  <input
                    type="text"
                    value={ageGender}
                    onChange={(e) => setAgeGender(e.target.value)}
                    className="w-full rounded border border-slate-300 px-3 py-2 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-500 mb-1">Time Slot</label>
                  <input
                    type="text"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full rounded border border-slate-300 px-3 py-2 text-slate-900 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-500 mb-1">Consultation Mode</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-slate-900"
                >
                  <option value="Video Consultation">Video Consultation</option>
                  <option value="In-person Clinic">In-person Clinic</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-500 mb-1">Chief Complaint / Condition</label>
                <input
                  type="text"
                  placeholder="e.g. Skin Rash, Acne, Eczema"
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-slate-900"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button type="button" onClick={onClose} className="rounded border border-slate-300 px-4 py-2 font-medium text-slate-700 hover:bg-slate-50">
                  Cancel
                </button>
                <button type="submit" className="rounded bg-emerald-600 px-5 py-2 font-semibold text-white hover:bg-emerald-700">
                  Confirm & Schedule
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
