import React, { useState } from 'react';
import { X, Building2, CheckCircle2, MapPin, Phone, Bed } from 'lucide-react';
import { createBranch } from '../../../api/organizations';

export default function AddBranchModal({ isOpen, onClose, onBranchAdded }) {
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [bedCapacity, setBedCapacity] = useState(0);
  const [success, setSuccess] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const branch = await createBranch({
        name,
        address,
        city: city || undefined,
        phone: phone || undefined,
        bedCapacity: Number(bedCapacity) || 0,
      });
      if (onBranchAdded) onBranchAdded(branch);
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        onClose();
      }, 1200);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not register this branch.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="flex w-full max-w-md flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-150">

        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-[#0FA87A]">
              <Building2 className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Add Facility Branch</h3>
              <p className="text-[11px] text-slate-500">Register a location under your organization</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X className="h-4 w-4" />
          </button>
        </div>

        {success ? (
          <div className="flex flex-col items-center justify-center p-8 text-center space-y-2">
            <CheckCircle2 className="h-12 w-12 text-[#0FA87A] animate-in zoom-in-50 duration-200" />
            <h4 className="text-base font-bold text-slate-900">Branch Registered</h4>
            <p className="text-xs text-slate-500">{name} added to your organization.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-xs">

            <div>
              <label className="block text-slate-700 font-semibold mb-1">Branch Facility Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Zoheaca Medicity South Extension"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-[#0FA87A] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1">City / Region</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Gurugram, Delhi"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-[#0FA87A] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1">Physical Street Address *</label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Plot / Street, Landmark, Pincode"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-[#0FA87A] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Direct Phone</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-mono focus:border-[#0FA87A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Inpatient Beds</label>
                <input
                  type="number"
                  min="0"
                  value={bedCapacity}
                  onChange={(e) => setBedCapacity(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-mono focus:border-[#0FA87A] focus:outline-none"
                />
              </div>
            </div>

            {error && <p className="text-red-600 font-medium">{error}</p>}

            <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 font-semibold hover:bg-slate-50 transition disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold shadow-xs hover:shadow-sm transition disabled:opacity-60"
              >
                {saving ? 'Registering…' : 'Register Branch'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
