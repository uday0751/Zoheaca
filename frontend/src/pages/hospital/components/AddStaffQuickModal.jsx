import React, { useState } from 'react';
import { X, UserPlus, CheckCircle2 } from 'lucide-react';
import { createHospitalStaff } from '../../../api/hospital';
import { STAFF_ROLES, ROLE_META, PERMISSIONS } from '../../../constants/staffRoles';

const EMPTY_FORM = { name: '', email: '', password: '', phone: '', staffRole: 'receptionist', permissions: [] };

export default function AddStaffQuickModal({ isOpen, onClose, onStaffAdded }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const togglePermission = (value) => {
    setForm((f) => ({
      ...f,
      permissions: f.permissions.includes(value)
        ? f.permissions.filter((p) => p !== value)
        : [...f.permissions, value],
    }));
  };

  const handleClose = () => {
    setForm(EMPTY_FORM);
    setError('');
    setSuccess(false);
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const staff = await createHospitalStaff(form);
      if (onStaffAdded) onStaffAdded(staff);
      setSuccess(true);
      setTimeout(handleClose, 1200);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create this staff account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="flex w-full max-w-md flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-150">

        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-[#0FA87A]">
              <UserPlus className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Add Staff Account</h3>
              <p className="text-[11px] text-slate-500">Fast Employee Onboarding & RBAC Access</p>
            </div>
          </div>
          <button onClick={handleClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X className="h-4 w-4" />
          </button>
        </div>

        {success ? (
          <div className="flex flex-col items-center justify-center p-8 text-center space-y-2">
            <CheckCircle2 className="h-12 w-12 text-[#0FA87A] animate-in zoom-in-50 duration-200" />
            <h4 className="text-base font-bold text-slate-900">Staff Account Created</h4>
            <p className="text-xs text-slate-500">{form.name} can now sign in with the password you set.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-xs">

            {/* Full Name */}
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Priya Nair"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-[#0FA87A] focus:outline-none"
              />
            </div>

            {/* Email & Phone */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="priya@zoheaca.com"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-[#0FA87A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Mobile Phone</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+91 98112 34567"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-mono focus:border-[#0FA87A] focus:outline-none"
                />
              </div>
            </div>

            {/* Password & Role */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Temporary Password *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="At least 8 characters"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-[#0FA87A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Staff Role *</label>
                <select
                  value={form.staffRole}
                  onChange={(e) => setForm({ ...form, staffRole: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 font-medium focus:border-[#0FA87A] focus:outline-none"
                >
                  {STAFF_ROLES.map((role) => (
                    <option key={role} value={role}>{ROLE_META[role]?.label || role}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Permissions */}
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Permissions</label>
              <div className="grid grid-cols-2 gap-1.5">
                {PERMISSIONS.map((perm) => (
                  <label
                    key={perm.value}
                    className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 cursor-pointer text-[11px] font-semibold transition ${
                      form.permissions.includes(perm.value)
                        ? 'border-[#0FA87A] bg-emerald-50 text-slate-900'
                        : 'border-slate-200 bg-white text-slate-500'
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="h-3 w-3"
                      checked={form.permissions.includes(perm.value)}
                      onChange={() => togglePermission(perm.value)}
                    />
                    {perm.label}
                  </label>
                ))}
              </div>
            </div>

            {error && <p className="text-rose-600 font-semibold">{error}</p>}

            <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
              <button
                type="button"
                onClick={handleClose}
                className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 font-semibold hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-lg bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold shadow-xs hover:shadow-sm transition disabled:opacity-60"
              >
                {submitting ? 'Creating…' : 'Create Staff Member'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
