import React, { useState, useEffect } from 'react';
import AdminLayout from './AdminLayout';
import { getWhatsAppProviderStatus } from '../../api/adminPg';
import { listFeatureFlags, upsertFeatureFlag } from '../../api/settings';
import {
  Settings,
  Zap,
  Layers,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';

// Every other settings category (General, Appointments, Communications,
// Payments, Data & Privacy, Security Policies) was removed — none of them
// have a real backing model or persistence path. Displaying pre-filled
// "current" values for platform config that doesn't exist (fake compliance
// certifications, fake DLT sender IDs, a fake "last updated by" name) is
// itself the kind of fabrication this page must not do, independent of
// whether the (non-existent) Save button was honest about not persisting.
// Only Feature Flags (a real FeatureFlag table) and the WhatsApp provider
// status check (a real live credential check) stay.
export default function AdminSettings() {
  const [activeTab, setActiveTab] = useState('features'); // features | integrations

  const [featureFlags, setFeatureFlags] = useState([]);
  const [flagsLoading, setFlagsLoading] = useState(true);
  const [flagsError, setFlagsError] = useState(null);
  const [newFlagKey, setNewFlagKey] = useState('');
  const [newFlagDescription, setNewFlagDescription] = useState('');

  const [toastMsg, setToastMsg] = useState(null);
  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const loadFeatureFlags = () => {
    setFlagsLoading(true);
    setFlagsError(null);
    listFeatureFlags()
      .then((flags) => setFeatureFlags(flags))
      .catch((err) => {
        setFlagsError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
        setFeatureFlags([]);
      })
      .finally(() => setFlagsLoading(false));
  };
  useEffect(loadFeatureFlags, []);

  const [whatsappStatus, setWhatsappStatus] = useState(null);
  useEffect(() => {
    getWhatsAppProviderStatus()
      .then((data) => setWhatsappStatus(data))
      .catch(() => setWhatsappStatus({ configured: null }));
  }, []);

  const handleToggleFeature = async (flag) => {
    try {
      await upsertFeatureFlag(flag.key, !flag.enabled, flag.description);
      showToast(`"${flag.key}" is now ${!flag.enabled ? 'enabled' : 'disabled'}.`);
      loadFeatureFlags();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update this flag.');
    }
  };

  const handleCreateFlag = async (e) => {
    e.preventDefault();
    if (!newFlagKey.trim()) return;
    try {
      await upsertFeatureFlag(newFlagKey.trim(), false, newFlagDescription);
      setNewFlagKey('');
      setNewFlagDescription('');
      showToast(`Created flag "${newFlagKey.trim()}" (disabled by default).`);
      loadFeatureFlags();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not create this flag.');
    }
  };

  return (
    <AdminLayout activeTitle="System Settings">
      {toastMsg && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-white text-xs font-semibold shadow-2xl animate-in slide-in-from-top-4 duration-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      <div className="space-y-4 pb-16">
        <div className="flex items-center gap-3 p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 border border-amber-100 shadow-2xs">
            <Settings className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">System Settings</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Real, PostgreSQL-backed platform configuration. Categories with no backing model aren't shown here.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs w-fit">
          {[
            { id: 'features', label: 'Feature Flags', icon: Zap, count: featureFlags.length },
            { id: 'integrations', label: 'Integrations', icon: Layers },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  isActive ? 'bg-amber-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span className={`inline-flex items-center justify-center rounded-full px-1.5 py-0.2 text-[10px] font-extrabold ${isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'}`}>
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {activeTab === 'features' && (
          <div className="space-y-3">
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
              <h3 className="font-extrabold text-slate-900 text-xs sm:text-sm">Platform Feature Flags</h3>
              <p className="text-[11px] text-slate-500">
                Every flag below is a real row, toggled here and audit-logged server-side. A flag with no row is read as
                off by any real consumer — never assumed on.
              </p>
            </div>

            <form onSubmit={handleCreateFlag} className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-wrap items-end gap-2.5">
              <div className="flex-1 min-w-[160px]">
                <label className="block font-bold text-slate-700 mb-1">New flag key</label>
                <input
                  type="text"
                  value={newFlagKey}
                  onChange={(e) => setNewFlagKey(e.target.value)}
                  placeholder="e.g. enableHealthPackages"
                  className="w-full rounded-xl border border-slate-200 p-2 text-xs font-mono"
                />
              </div>
              <div className="flex-1 min-w-[200px]">
                <label className="block font-bold text-slate-700 mb-1">Description</label>
                <input
                  type="text"
                  value={newFlagDescription}
                  onChange={(e) => setNewFlagDescription(e.target.value)}
                  placeholder="What this flag governs"
                  className="w-full rounded-xl border border-slate-200 p-2 text-xs"
                />
              </div>
              <button type="submit" className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700">
                Create Flag
              </button>
            </form>

            {flagsLoading ? (
              <p className="p-6 text-center text-xs text-slate-500">Loading feature flags…</p>
            ) : flagsError ? (
              <p className="p-6 text-center text-xs text-rose-600">{flagsError}</p>
            ) : featureFlags.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 rounded-2xl bg-white border border-slate-200/90">
                No feature flags yet — create one above.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                {featureFlags.map((flag) => (
                  <div key={flag.id} className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between hover:border-amber-200 transition-colors">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-mono text-xs font-extrabold text-slate-900">{flag.key}</span>
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[9px] font-extrabold border ${flag.enabled ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                          {flag.enabled ? 'Enabled' : 'Disabled'}
                        </span>
                      </div>
                      {flag.description && <p className="mt-2 text-slate-600 leading-relaxed">{flag.description}</p>}
                      <p className="mt-2 text-[10px] text-slate-400">Last updated {new Date(flag.updatedAt).toLocaleString()}</p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-end">
                      <button
                        onClick={() => handleToggleFeature(flag)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${flag.enabled ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100' : 'bg-slate-900 text-white hover:bg-slate-800'}`}
                      >
                        {flag.enabled ? 'Disable Flag' : 'Enable Flag'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'integrations' && (
          <div className="space-y-3">
            <div className="p-4 rounded-2xl bg-white border border-amber-300 ring-1 ring-amber-100 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                    <Layers className="h-4 w-4" />
                  </span>
                  <div>
                    <h4 className="font-extrabold text-slate-900 text-xs">WhatsApp Business Provider</h4>
                    <span className="text-[10px] text-slate-400">Real credential check</span>
                  </div>
                </div>
                {whatsappStatus === null ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[9px] font-extrabold text-slate-500 border border-slate-200">Checking&hellip;</span>
                ) : whatsappStatus.configured === null ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[9px] font-extrabold text-slate-500 border border-slate-200">Status unavailable</span>
                ) : (
                  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[9px] font-extrabold border ${whatsappStatus.configured ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-rose-50 text-rose-800 border-rose-200'}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${whatsappStatus.configured ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                    <span>{whatsappStatus.configured ? 'Configured' : 'Not Configured'}</span>
                  </span>
                )}
              </div>
              <p className="mt-3 p-2.5 rounded-xl bg-amber-50/60 border border-amber-100 text-[11px] text-amber-900">
                Live check of <span className="font-mono">{whatsappStatus?.provider || 'the configured provider'}</span> via <span className="font-mono">GET /whatsapp/provider-status</span> — reports credential presence only, not message-level delivery health.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs text-[11px] text-slate-500">
              No other third-party integration (SMS, email, payments, video, analytics, storage) has live health monitoring wired up yet. Rather than show fabricated uptime/latency numbers for them, they're not listed here until real monitoring exists.
              <span className="inline-flex items-center gap-1 ml-1 text-slate-400">
                <ExternalLink className="h-3 w-3" />
              </span>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
