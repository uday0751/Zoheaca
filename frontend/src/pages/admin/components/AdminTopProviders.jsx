import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Stethoscope,
  Building2,
  Star,
  CheckCircle2,
  TrendingUp,
  ArrowRight,
  ShieldCheck,
  Medal,
  Users,
} from 'lucide-react';
import { getAdminAnalytics } from '../../../api/adminPg';

export default function AdminTopProviders() {
  const [activeTab, setActiveTab] = useState('doctors');
  const [doctors, setDoctors] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    getAdminAnalytics()
      .then((data) => {
        if (cancelled) return;
        setDoctors((data.appointments?.topDoctorsByVolume || []).map((d, i) => ({
          rank: i + 1, name: d.name, specialty: d.specialty || 'General', appointments: d.volume,
          completionRate: `${d.completionRatePct}%`, rating: d.ratingCount > 0 ? d.avgRating.toFixed(1) : '—',
        })));
        setHospitals((data.providers?.topFacilitiesByVolume || []).map((h, i) => ({
          rank: i + 1, name: h.name, city: h.city || 'Unknown', appointments: h.volume,
          completionRate: `${h.completionRatePct}%`,
        })));
      })
      .catch((err) => { if (!cancelled) setError(err.response?.data?.message || 'Unable to load top providers.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const getRankBadge = (rank) => {
    switch (rank) {
      case 1:
        return 'bg-gradient-to-r from-amber-200 via-amber-100 to-amber-200 text-amber-950 border-amber-300/90 font-black shadow-xs shadow-amber-500/20';
      case 2:
        return 'bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200 text-slate-900 border-slate-300/90 font-black shadow-xs';
      case 3:
        return 'bg-gradient-to-r from-orange-200/80 via-orange-100 to-orange-200/80 text-orange-950 border-orange-300/80 font-black shadow-xs';
      default:
        return 'bg-slate-100 text-slate-600 border-slate-200 font-bold';
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200/90 bg-white p-8 shadow-xs text-center text-xs text-slate-500">
        Loading top providers…
      </div>
    );
  }
  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200/90 bg-rose-50 p-8 shadow-xs text-center text-xs text-rose-700">
        {error}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs flex flex-col justify-between">
      
      {/* Header & Tabs */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-[#D97706] border border-amber-100 shadow-2xs">
              <Award className="h-4.5 w-4.5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
                Top Performing Providers
              </h3>
              <p className="text-[11px] text-slate-500">
                Ranked by volume throughput, consultation completion &amp; patient ratings
              </p>
            </div>
          </div>

          <div className="flex items-center rounded-xl bg-slate-100 p-0.5 border border-slate-200/80 shadow-inner">
            <button
              type="button"
              onClick={() => setActiveTab('doctors')}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[10px] sm:text-[11px] font-bold transition-all ${
                activeTab === 'doctors'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Stethoscope className="h-3 w-3 text-[#D97706]" />
              <span>Top Doctors</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('hospitals')}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[10px] sm:text-[11px] font-bold transition-all ${
                activeTab === 'hospitals'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Building2 className="h-3 w-3 text-blue-600" />
              <span>Top Facilities</span>
            </button>
          </div>
        </div>

        {/* Tab 1: Doctors */}
        {activeTab === 'doctors' && doctors.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">No appointment volume recorded yet.</div>
        ) : activeTab === 'doctors' && (
          <div className="mt-2.5 overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead>
                <tr className="border-b border-slate-100 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 bg-slate-50/60">
                  <th className="py-2.5 px-3 rounded-l-xl">Rank</th>
                  <th className="py-2.5 px-3">Clinician</th>
                  <th className="py-2.5 px-3">Consults</th>
                  <th className="py-2.5 px-3">Completion</th>
                  <th className="py-2.5 px-3 text-right rounded-r-xl">Rating</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {doctors.map((doc) => (
                  <tr key={doc.rank} className="hover:bg-amber-50/20 transition-colors group">
                    {/* Rank */}
                    <td className="py-2.5 px-3">
                      <span className={`inline-flex h-6 w-6 items-center justify-center rounded-lg text-xs border ${getRankBadge(doc.rank)}`}>
                        #{doc.rank}
                      </span>
                    </td>

                    {/* Doctor Info */}
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2.5 min-w-[180px]">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800 font-extrabold text-xs border border-amber-200 shadow-2xs">
                          {doc.name?.trim()?.charAt(0)?.toUpperCase() || 'D'}
                        </div>
                        <div className="min-w-0">
                          <p className="font-extrabold text-slate-900 group-hover:text-[#D97706] transition-colors truncate text-xs">{doc.name}</p>
                          <p className="text-[10px] text-slate-400 truncate">{doc.specialty}</p>
                        </div>
                      </div>
                    </td>

                    {/* Appointments */}
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className="font-black text-slate-900 text-xs">{doc.appointments}</span>
                      <span className="text-[10px] text-slate-400 block font-medium">consults</span>
                    </td>

                    {/* Completion Rate */}
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className="font-extrabold text-emerald-700 text-xs">{doc.completionRate}</span>
                      <span className="text-[10px] text-slate-400 block font-medium">completed</span>
                    </td>

                    {/* Rating */}
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-0.5 border border-amber-200/80 shadow-2xs">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                        <span className="font-black text-slate-900 text-xs">{doc.rating}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 2: Hospitals */}
        {activeTab === 'hospitals' && hospitals.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">No appointment volume recorded yet.</div>
        ) : activeTab === 'hospitals' && (
          <div className="mt-2.5 overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead>
                <tr className="border-b border-slate-100 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 bg-slate-50/60">
                  <th className="py-2.5 px-3 rounded-l-xl">Rank</th>
                  <th className="py-2.5 px-3">Hospital / Facility</th>
                  <th className="py-2.5 px-3">Total Volume</th>
                  <th className="py-2.5 px-3">Fulfillment</th>
                  <th className="py-2.5 px-3 text-right rounded-r-xl">Satisfaction</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {hospitals.map((hosp) => (
                  <tr key={hosp.rank} className="hover:bg-blue-50/20 transition-colors group">
                    {/* Rank */}
                    <td className="py-2.5 px-3">
                      <span className={`inline-flex h-6 w-6 items-center justify-center rounded-lg text-xs border ${getRankBadge(hosp.rank)}`}>
                        #{hosp.rank}
                      </span>
                    </td>

                    {/* Hospital Info */}
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2.5 min-w-[200px]">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 font-extrabold text-xs border border-blue-200 shadow-2xs">
                          <Building2 className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-extrabold text-slate-900 group-hover:text-blue-600 transition-colors truncate text-xs">{hosp.name}</p>
                          <p className="text-[10px] text-slate-400 truncate">{hosp.city}</p>
                        </div>
                      </div>
                    </td>

                    {/* Total Appointments */}
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className="font-black text-slate-900 text-xs">{hosp.appointments.toLocaleString()}</span>
                      <span className="text-[10px] text-slate-400 block font-medium">consultations</span>
                    </td>

                    {/* Completion Rate */}
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className="font-extrabold text-emerald-700 text-xs">{hosp.completionRate}</span>
                      <span className="text-[10px] text-slate-400 block font-medium">completed</span>
                    </td>

                    {/* Rating — no per-organization rating exists yet */}
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <span className="text-[10px] text-slate-400 font-medium">Not tracked</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
        <span className="text-slate-400 text-[10px] sm:text-[11px]">
          Ranked by real appointment volume, refreshed on every page load
        </span>
        <Link
          to={activeTab === 'doctors' ? '/admin/doctors' : '/admin/hospitals'}
          className="font-bold text-amber-700 hover:text-amber-800 flex items-center gap-1 text-xs"
        >
          <span>{activeTab === 'doctors' ? 'All Doctors' : 'All Facilities'}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

    </div>
  );
}
