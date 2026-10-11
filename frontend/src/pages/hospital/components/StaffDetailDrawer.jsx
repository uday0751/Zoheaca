import React from 'react';
import {
  X,
  ShieldCheck,
  Phone,
  Mail,
  Calendar,
} from 'lucide-react';
import { ROLE_META, PERMISSIONS } from '../../../constants/staffRoles';

function initials(name = '') {
  return name.split(' ').filter(Boolean).map((n) => n[0]).join('').slice(0, 2).toUpperCase() || '?';
}

function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export default function StaffDetailDrawer({ staff, isOpen, onClose }) {
  if (!isOpen || !staff) return null;

  const user = staff.user || {};
  const meta = ROLE_META[staff.staffRole] || { label: staff.staffRole, description: '' };
  const isActive = user.accountStatus === 'active';

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs">
      <div className="flex w-full max-w-md flex-col bg-white shadow-2xl animate-in slide-in-from-right duration-200 h-full overflow-hidden">

        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-[#0FA87A]">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Staff Profile & Access</h3>
              <p className="text-[11px] text-slate-500 font-mono">{meta.label}</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs text-slate-800">

          {/* Avatar & Name Header */}
          <div className="flex items-center gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-extrabold text-xl shadow-xs shrink-0 bg-[#0FA87A]">
              {initials(user.name)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-slate-900 truncate">{user.name}</h2>
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-100 text-slate-600 border-slate-200'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                  {user.accountStatus || 'unknown'}
                </span>
              </div>
              <p className="text-xs font-semibold text-slate-700 mt-0.5">{meta.label}</p>
              <p className="text-[11px] text-slate-500">{meta.description}</p>
            </div>
          </div>

          {/* Contact Details */}
          <div className="space-y-2 border-b border-slate-100 pb-4">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">CONTACT & TENURE</span>
            <div className="grid grid-cols-1 gap-2 text-slate-700">
              <div className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                <Mail className="h-3.5 w-3.5 text-slate-400" />
                <span className="font-mono">{user.email || '—'}</span>
              </div>
              <div className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                <Phone className="h-3.5 w-3.5 text-slate-400" />
                <span className="font-mono">{user.phone || '—'}</span>
              </div>
              <div className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                <span>Joined {formatDate(staff.createdAt)}</span>
              </div>
            </div>
          </div>

          {/* Access Control & Permissions Matrix — read-only display of the
              real permission set. There is no hospital-facing endpoint to
              edit a staff member's permissions (only an admin-only one
              exists), so this never pretends a toggle here does anything. */}
          <div className="space-y-3 border-b border-slate-100 pb-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">GRANTED PRIVILEGES ({staff.permissions?.length || 0})</span>
              <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">
                {meta.label}
              </span>
            </div>

            <div className="space-y-2">
              {PERMISSIONS.map((perm) => {
                const hasPerm = staff.permissions?.includes(perm.value);
                return (
                  <div
                    key={perm.value}
                    className={`p-3 rounded-xl border flex items-start justify-between gap-3 transition ${
                      hasPerm
                        ? 'bg-emerald-50/50 border-emerald-200 text-slate-900'
                        : 'bg-slate-50/50 border-slate-200 text-slate-400 opacity-60'
                    }`}
                  >
                    <div>
                      <p className="font-bold text-xs">{perm.label}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{perm.description}</p>
                    </div>
                    <div className={`w-5 h-5 rounded-md flex items-center justify-center text-xs font-bold shrink-0 ${
                      hasPerm ? 'bg-[#0FA87A] text-white' : 'border border-slate-300 bg-white'
                    }`}>
                      {hasPerm ? '✓' : ''}
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-400">
              Permissions are granted by the platform admin console and shown here read-only.
            </p>
          </div>

        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end border-t border-slate-200 bg-slate-50 px-6 py-4">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition"
          >
            Done
          </button>
        </div>

      </div>
    </div>
  );
}
