import React, { useEffect, useState } from 'react';
import HospitalLayout from './HospitalLayout';
import { getMyHospitalOrganization } from '../../api/hospital';
import { listMyBranches, setBranchActive, updateMyOrganization } from '../../api/organizations';
import {
  Settings,
  Building2,
  MapPin,
  Plus,
  Save,
  CheckCircle2,
  BadgeCheck,
} from 'lucide-react';

import AddBranchModal from './components/AddBranchModal';
import EmptyState from './components/ui/EmptyState';
import { Skeleton } from './components/ui/Skeleton';

const EMPTY_PROFILE = { name: '', address: '', city: '', state: '', country: '', registrationNumber: '', bedCapacity: 0 };

export default function HospitalSettings() {
  const [activeSection, setActiveSection] = useState('profile');

  const [organization, setOrganization] = useState(null);
  const [orgLoading, setOrgLoading] = useState(true);
  const [orgError, setOrgError] = useState(null);
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const [branches, setBranches] = useState([]);
  const [branchesLoading, setBranchesLoading] = useState(true);
  const [branchesError, setBranchesError] = useState(null);
  const [addBranchOpen, setAddBranchOpen] = useState(false);

  const [toastMsg, setToastMsg] = useState(null);
  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const loadOrganization = () => {
    setOrgLoading(true);
    setOrgError(null);
    getMyHospitalOrganization()
      .then((org) => {
        setOrganization(org);
        setProfile({
          name: org.name || '',
          address: org.address || '',
          city: org.city || '',
          state: org.state || '',
          country: org.country || '',
          registrationNumber: org.registrationNumber || '',
          bedCapacity: org.bedCapacity || 0,
        });
      })
      .catch((err) => setOrgError(err.response?.data?.message || 'Unable to load organization profile.'))
      .finally(() => setOrgLoading(false));
  };

  const loadBranches = () => {
    setBranchesLoading(true);
    setBranchesError(null);
    listMyBranches()
      .then((list) => setBranches(list || []))
      .catch((err) => setBranchesError(err.response?.data?.message || 'Unable to load branches.'))
      .finally(() => setBranchesLoading(false));
  };

  useEffect(() => {
    loadOrganization();
    loadBranches();
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveError('');
    try {
      const updated = await updateMyOrganization({
        name: profile.name,
        address: profile.address,
        city: profile.city,
        state: profile.state,
        country: profile.country,
        registrationNumber: profile.registrationNumber,
        bedCapacity: Number(profile.bedCapacity) || 0,
      });
      setOrganization(updated);
      showToast('Facility profile updated.');
    } catch (err) {
      setSaveError(err.response?.data?.message || 'Could not save these changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleBranchAdded = () => {
    loadBranches();
    showToast('Branch registered successfully!');
  };

  const handleToggleBranchActive = async (branch) => {
    try {
      await setBranchActive(branch._id, !branch.active);
      loadBranches();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update this branch.');
    }
  };

  return (
    <HospitalLayout activeTitle="Hospital Organization Settings">

      {toastMsg && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-white text-xs font-semibold shadow-2xl animate-in slide-in-from-top-4 duration-200">
          <CheckCircle2 className="h-4 w-4 text-[#0FA87A]" />
          <span>{toastMsg}</span>
        </div>
      )}

      <div className="space-y-6 pb-12">

        {/* Header */}
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200 shadow-xs">
                <Settings className="h-5 w-5" />
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                Hospital Organization Settings
              </h1>
              {organization?.verified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200">
                  <BadgeCheck className="h-3 w-3 text-emerald-600" />
                  Verified
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">Facility profile and multi-branch network.</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'profile', label: 'Facility Profile', icon: Building2 },
              { id: 'branches', label: 'Branch Network', icon: MapPin },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveSection(tab.id)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                  activeSection === tab.id
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <tab.icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Facility Profile */}
        {activeSection === 'profile' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-6">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">Hospital Registration &amp; Address</h3>
              <p className="text-xs text-slate-500">This is your organization's real, saved profile.</p>
            </div>

            {orgLoading ? (
              <div className="space-y-3 py-2">
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-9 w-2/3" />
              </div>
            ) : orgError ? (
              <EmptyState
                icon={Building2}
                tone="error"
                title="Unable to load facility profile"
                description={orgError}
                action={<button onClick={loadOrganization} className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">Retry</button>}
              />
            ) : (
              <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Registered Facility Name *</label>
                    <input
                      type="text"
                      required
                      value={profile.name}
                      onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-slate-900 font-semibold focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Registration Number</label>
                    <input
                      type="text"
                      value={profile.registrationNumber}
                      onChange={(e) => setProfile({ ...profile, registrationNumber: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-slate-900 font-mono focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Licensed Bed Capacity</label>
                    <input
                      type="number"
                      min="0"
                      value={profile.bedCapacity}
                      onChange={(e) => setProfile({ ...profile, bedCapacity: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-slate-900 font-mono focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider text-slate-400">Main Campus Address</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-slate-700 font-semibold mb-1">Street Address *</label>
                      <input
                        type="text"
                        required
                        value={profile.address}
                        onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-slate-900 focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 font-semibold mb-1">City</label>
                      <input
                        type="text"
                        value={profile.city}
                        onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-slate-900 focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 font-semibold mb-1">State</label>
                      <input
                        type="text"
                        value={profile.state}
                        onChange={(e) => setProfile({ ...profile, state: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-slate-900 focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 font-semibold mb-1">Country</label>
                      <input
                        type="text"
                        value={profile.country}
                        onChange={(e) => setProfile({ ...profile, country: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-slate-900 focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {saveError && <p className="text-rose-600 font-medium">{saveError}</p>}

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition disabled:opacity-60"
                  >
                    <Save className="h-4 w-4" />
                    <span>{saving ? 'Saving…' : 'Save Changes'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* Branch Network */}
        {activeSection === 'branches' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Hospital Branch Network</h3>
                <p className="text-xs text-slate-500">Real locations registered under your organization.</p>
              </div>

              <button
                onClick={() => setAddBranchOpen(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Register New Branch</span>
              </button>
            </div>

            {branchesLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32 w-full rounded-2xl" />)}
              </div>
            ) : branchesError ? (
              <EmptyState icon={MapPin} tone="error" title="Unable to load branches" description={branchesError} />
            ) : branches.length === 0 ? (
              <EmptyState icon={MapPin} title="No branches registered yet" description="Your organization currently operates as a single location." />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {branches.map((br) => (
                  <div
                    key={br._id}
                    className="p-5 rounded-2xl border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-emerald-400 transition space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-[10.5px] font-bold px-2 py-0.5 rounded-full ${
                          br.active ? 'text-emerald-700 bg-emerald-50 border border-emerald-200' : 'text-slate-600 bg-slate-200/80'
                        }`}
                      >
                        {br.active ? 'Active' : 'Inactive'}
                      </span>
                      <button
                        onClick={() => handleToggleBranchActive(br)}
                        className="text-[10.5px] font-semibold text-slate-500 hover:text-slate-800 underline"
                      >
                        {br.active ? 'Deactivate' : 'Reactivate'}
                      </button>
                    </div>

                    <div>
                      <h4 className="font-bold text-slate-900 text-sm leading-snug">{br.name}</h4>
                      <p className="text-[11px] text-slate-500 mt-1 flex items-start gap-1">
                        <MapPin className="h-3 w-3 text-slate-400 shrink-0 mt-0.5" />
                        <span>{br.address}{br.city ? `, ${br.city}` : ''}</span>
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-200 grid grid-cols-2 gap-2 text-[11px] text-slate-600 font-medium">
                      <div>{br.bedCapacity || 0} Beds</div>
                      <div className="text-right truncate">{br.phone || '—'}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>

      <AddBranchModal
        isOpen={addBranchOpen}
        onClose={() => setAddBranchOpen(false)}
        onBranchAdded={handleBranchAdded}
      />

    </HospitalLayout>
  );
}
