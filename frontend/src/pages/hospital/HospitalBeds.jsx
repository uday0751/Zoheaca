import React, { useEffect, useMemo, useState } from 'react';
import HospitalLayout from './HospitalLayout';
import AllocateBedModal from './components/AllocateBedModal';
import EmptyState from './components/ui/EmptyState';
import { CardSkeletonRow, Skeleton } from './components/ui/Skeleton';
import { listHospitalWards, getHospitalBedAvailability, setHospitalBedStatus, dischargeHospitalAdmission, listHospitalAdmissions } from '../../api/hospital';
import {
  Bed,
  Building2,
  CheckCircle2,
  Wrench,
  Plus,
  Search,
  Stethoscope,
  Check,
} from 'lucide-react';

export default function HospitalBeds() {
  const [wards, setWards] = useState([]);
  const [availability, setAvailability] = useState(null);
  const [admissions, setAdmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [selectedWard, setSelectedWard] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [isAllocateModalOpen, setIsAllocateModalOpen] = useState(false);
  const [actionError, setActionError] = useState(null);

  const load = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [wardList, avail, admissionList] = await Promise.all([
        listHospitalWards(),
        getHospitalBedAvailability(),
        listHospitalAdmissions({ status: 'admitted', limit: 200 }),
      ]);
      setWards(wardList || []);
      setAvailability(avail);
      setAdmissions(admissionList.admissions || []);
    } catch (err) {
      setLoadError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
      setWards([]);
      setAvailability(null);
      setAdmissions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const admissionByBedId = useMemo(() => {
    const map = new Map();
    for (const a of admissions) if (a.bedId) map.set(a.bedId, a);
    return map;
  }, [admissions]);

  const flatBeds = useMemo(() => {
    return wards.flatMap((w) =>
      (w.beds || []).map((b) => ({ ...b, wardId: w._id, wardName: w.name, admission: admissionByBedId.get(b._id) || null }))
    );
  }, [wards, admissionByBedId]);

  const filteredBeds = useMemo(() => {
    return flatBeds.filter((b) => {
      if (selectedWard !== 'all' && b.wardId !== selectedWard) return false;
      const effectiveStatus = b.admission ? 'occupied' : b.status;
      if (selectedStatus !== 'all' && effectiveStatus !== selectedStatus) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          b.bedNumber.toLowerCase().includes(q) ||
          b.wardName.toLowerCase().includes(q) ||
          b.admission?.patient?.name?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [flatBeds, selectedWard, selectedStatus, search]);

  const handleDischarge = async (admissionId) => {
    setActionError(null);
    try {
      await dischargeHospitalAdmission(admissionId);
      await load();
    } catch (err) {
      setActionError(err.response?.data?.message || 'Could not discharge this patient.');
    }
  };

  const handleMarkAvailable = async (bedId) => {
    setActionError(null);
    try {
      await setHospitalBedStatus(bedId, 'available');
      await load();
    } catch (err) {
      setActionError(err.response?.data?.message || 'Could not update this bed.');
    }
  };

  const handleMarkMaintenance = async (bedId) => {
    setActionError(null);
    try {
      await setHospitalBedStatus(bedId, 'maintenance');
      await load();
    } catch (err) {
      setActionError(err.response?.data?.message || 'Could not update this bed.');
    }
  };

  const totals = availability?.totals || { totalBeds: 0, available: 0, occupied: 0, maintenance: 0 };
  const overallOccupancy = totals.totalBeds ? Math.round((totals.occupied / totals.totalBeds) * 100) : 0;

  return (
    <HospitalLayout activeTitle="Beds">
      <div className="w-full space-y-6 pb-12">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-600">
              <span>Operations Management</span>
              <span>•</span>
              <span>Inpatient Ward Logistics</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
              Beds &amp; Wards Allocation Console
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Real ward occupancy and bed status, derived live from current admissions.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setIsAllocateModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors"
            >
              <Plus className="h-4 w-4" /> Admit &amp; Allocate
            </button>
          </div>
        </div>

        {actionError && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{actionError}</div>
        )}

        {loading ? (
          <div className="space-y-5">
            <CardSkeletonRow count={4} />
            <Skeleton className="h-40 w-full rounded-xl" />
          </div>
        ) : loadError ? (
          <div className="rounded-xl border border-slate-200 bg-white">
            <EmptyState
              icon={Bed}
              tone="error"
              title="Unable to load bed data"
              description={loadError}
              action={<button onClick={load} className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">Retry</button>}
            />
          </div>
        ) : (
          <>
            {/* 4 Overview Metric Cards */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Capacity</span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100"><Building2 className="h-4 w-4" /></div>
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-slate-900">{totals.totalBeds}</span>
                  <span className="text-[11px] text-slate-500">Total hospital beds</span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Available Beds</span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100"><CheckCircle2 className="h-4 w-4" /></div>
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-emerald-900">{totals.available}</span>
                  <span className="text-[11px] font-medium text-emerald-600">Ready for admission</span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-purple-700">Occupied Beds</span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-50 text-purple-600 border border-purple-100"><Bed className="h-4 w-4" /></div>
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-purple-900">{totals.occupied}</span>
                  <span className="text-[11px] text-slate-500">{overallOccupancy}% occupancy</span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">Maintenance</span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 border border-amber-100"><Wrench className="h-4 w-4" /></div>
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-amber-900">{totals.maintenance}</span>
                  <span className="text-[11px] text-amber-600 font-medium">Out of service</span>
                </div>
              </div>
            </div>

            {/* Ward Capacity Cards */}
            {wards.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white">
                <EmptyState icon={Building2} title="No beds configured yet" description="Configure your hospital's wards and beds to start tracking availability." />
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                {(availability?.wards || []).map((ward) => (
                  <div key={ward.wardId} className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">{ward.wardName}</h4>
                      <div className="mt-3 space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-500">Occupancy</span>
                          <strong className="text-slate-900">{ward.occupied} / {ward.totalBeds}</strong>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${ward.totalBeds && ward.occupied / ward.totalBeds >= 0.8 ? 'bg-amber-500' : 'bg-emerald-600'}`}
                            style={{ width: `${ward.totalBeds ? (ward.occupied / ward.totalBeds) * 100 : 0}%` }}
                          />
                        </div>
                      </div>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
                      <span className="text-emerald-700 font-bold flex items-center gap-1"><Check className="h-3 w-3" /> {ward.available} Available</span>
                      <span className="text-amber-700 font-medium">{ward.maintenance} Maintenance</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Individual Beds Console */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
              <div className="border-b border-slate-200 p-4 space-y-3 bg-slate-50/40">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex gap-1.5 overflow-x-auto">
                    {[
                      { key: 'all', label: 'All Beds' },
                      { key: 'available', label: 'Available' },
                      { key: 'occupied', label: 'Occupied' },
                      { key: 'maintenance', label: 'Maintenance' },
                    ].map((tab) => (
                      <button
                        key={tab.key}
                        onClick={() => setSelectedStatus(tab.key)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                          selectedStatus === tab.key ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={selectedWard}
                      onChange={(e) => setSelectedWard(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none"
                    >
                      <option value="all">All Wards</option>
                      {wards.map((w) => <option key={w._id} value={w._id}>{w.name}</option>)}
                    </select>
                    <div className="relative min-w-[200px]">
                      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                      <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search bed, patient…"
                        className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-800 outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-5">
                {filteredBeds.length === 0 ? (
                  <EmptyState icon={Bed} title="No beds match this filter" description="Try a different ward, status, or search term." />
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {filteredBeds.map((bed) => {
                      const isOccupied = Boolean(bed.admission);
                      const isMaintenance = !isOccupied && bed.status === 'maintenance';
                      const isAvailable = !isOccupied && !isMaintenance;

                      return (
                        <div
                          key={bed._id}
                          className={`rounded-xl border p-4 flex flex-col justify-between transition-all ${
                            isOccupied ? 'border-slate-200 bg-white shadow-2xs' : isAvailable ? 'border-emerald-200 bg-emerald-50/20 shadow-xs' : 'border-amber-200 bg-amber-50/20'
                          }`}
                        >
                          <div>
                            <div className="flex items-start justify-between">
                              <div>
                                <span className="text-xs font-bold text-slate-800">{bed.bedNumber}</span>
                                <p className="text-[11px] text-slate-500 mt-0.5">{bed.wardName}</p>
                              </div>
                              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                isOccupied ? 'bg-purple-50 text-purple-700 border border-purple-200' : isAvailable ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}>
                                {isOccupied ? 'Occupied' : isAvailable ? 'Available' : 'Maintenance'}
                              </span>
                            </div>

                            {isOccupied ? (
                              <div className="mt-3 rounded-lg bg-slate-50 p-2.5 space-y-1 text-xs">
                                <p className="font-bold text-slate-900">{bed.admission.patient?.name}</p>
                                {bed.admission.doctor && (
                                  <p className="text-[11px] text-slate-600 flex items-center gap-1 pt-1 border-t border-slate-200/60">
                                    <Stethoscope className="h-3 w-3 text-slate-400" /> {bed.admission.doctor.name}
                                  </p>
                                )}
                                <p className="text-[10px] text-slate-400">Admitted: {new Date(bed.admission.admittedAt).toLocaleDateString()}</p>
                              </div>
                            ) : isAvailable ? (
                              <div className="mt-3 rounded-lg bg-emerald-50/50 p-2.5 text-center text-xs text-emerald-800 font-medium">
                                <CheckCircle2 className="h-5 w-5 text-emerald-600 mx-auto mb-1" />
                                <span>Ready for Admission</span>
                              </div>
                            ) : (
                              <div className="mt-3 rounded-lg bg-amber-50/50 p-2.5 text-center text-xs text-amber-800 font-medium">
                                <Wrench className="h-5 w-5 text-amber-600 mx-auto mb-1" />
                                <span>Out of Service</span>
                              </div>
                            )}
                          </div>

                          <div className="mt-4 pt-2.5 border-t border-slate-100 flex items-center justify-end text-xs">
                            {isOccupied && (
                              <button onClick={() => handleDischarge(bed.admission._id)} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50">
                                Discharge
                              </button>
                            )}
                            {isAvailable && (
                              <button onClick={() => handleMarkMaintenance(bed._id)} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50">
                                Mark Maintenance
                              </button>
                            )}
                            {isMaintenance && (
                              <button onClick={() => handleMarkAvailable(bed._id)} className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 shadow-2xs">
                                Mark Available
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      <AllocateBedModal
        isOpen={isAllocateModalOpen}
        onClose={() => setIsAllocateModalOpen(false)}
        onAllocated={load}
      />
    </HospitalLayout>
  );
}
