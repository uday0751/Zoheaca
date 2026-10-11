import React, { useState } from 'react';
import { X, Clock, Calendar, Check, AlertCircle } from 'lucide-react';

export default function ManageAvailabilityModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  const [status, setStatus] = useState('Available');
  const [morningStart, setMorningStart] = useState('09:00 AM');
  const [morningEnd, setMorningEnd] = useState('01:00 PM');
  const [eveningStart, setEveningStart] = useState('04:00 PM');
  const [eveningEnd, setEveningEnd] = useState('07:00 PM');
  const [slotDuration, setSlotDuration] = useState('15 mins');
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => {
      onClose();
      setSaved(false);
    }, 1000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-150 text-xs">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-emerald-600" />
            <h3 className="text-base font-bold text-slate-900">Manage Practice Availability</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          {saved ? (
            <div className="py-8 text-center space-y-2">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <Check className="h-6 w-6" />
              </div>
              <h4 className="text-sm font-bold text-slate-900">Availability Saved Successfully!</h4>
              <p className="text-slate-500">Your patient booking slots have been updated across Zoheaca network.</p>
            </div>
          ) : (
            <>
              {/* Practice Status Selector */}
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-2">Current Doctor Status</label>
                <div className="grid grid-cols-3 gap-2">
                  {['Available', 'In Consultation', 'On Break'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatus(st)}
                      className={`py-2 px-3 rounded-lg border font-medium text-center transition-all ${
                        status === st
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-700 font-semibold'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {/* Working Hours */}
              <div className="space-y-3">
                <label className="block text-xs font-semibold uppercase text-slate-500">Today's Working Hours</label>
                
                {/* Morning Session */}
                <div className="rounded-lg border border-slate-200 p-3.5 bg-slate-50 space-y-2">
                  <span className="font-semibold text-slate-800">Morning Session</span>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <span className="text-[11px] text-slate-500">Start Time</span>
                      <input
                        type="text"
                        value={morningStart}
                        onChange={(e) => setMorningStart(e.target.value)}
                        className="w-full mt-1 rounded border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-slate-900"
                      />
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500">End Time</span>
                      <input
                        type="text"
                        value={morningEnd}
                        onChange={(e) => setMorningEnd(e.target.value)}
                        className="w-full mt-1 rounded border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-slate-900"
                      />
                    </div>
                  </div>
                </div>

                {/* Evening Session */}
                <div className="rounded-lg border border-slate-200 p-3.5 bg-slate-50 space-y-2">
                  <span className="font-semibold text-slate-800">Evening Session</span>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <span className="text-[11px] text-slate-500">Start Time</span>
                      <input
                        type="text"
                        value={eveningStart}
                        onChange={(e) => setEveningStart(e.target.value)}
                        className="w-full mt-1 rounded border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-slate-900"
                      />
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500">End Time</span>
                      <input
                        type="text"
                        value={eveningEnd}
                        onChange={(e) => setEveningEnd(e.target.value)}
                        className="w-full mt-1 rounded border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-slate-900"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Slot Granularity */}
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Appointment Slot Duration</label>
                <select
                  value={slotDuration}
                  onChange={(e) => setSlotDuration(e.target.value)}
                  className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-slate-900"
                >
                  <option value="15 mins">15 Minutes / Slot</option>
                  <option value="20 mins">20 Minutes / Slot</option>
                  <option value="30 mins">30 Minutes / Slot</option>
                </select>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        {!saved && (
          <div className="flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-3.5">
            <button onClick={onClose} className="rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700 hover:bg-slate-100">
              Cancel
            </button>
            <button onClick={handleSave} className="rounded-lg bg-emerald-600 px-5 py-2 font-semibold text-white hover:bg-emerald-700">
              Save Availability
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
