import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import PatientNavbar from '../navbar/PatientNavbar';
import {
  Search, MapPin, ChevronDown, Stethoscope, Building2, FlaskConical,
  CheckCircle2, ShieldCheck, ExternalLink, AlertCircle, Inbox,
} from 'lucide-react';
import { listDiscoveryCities, searchDiscoveryDoctors, searchDiscoveryHospitals, searchDiscoveryLabs } from '../../api/discovery';

// Shared results page for all three Home-page search tabs (Doctors /
// Hospitals / Labs & Tests). Every result comes from the real Discovery*
// Postgres catalogue via search/*.js — there is no hardcoded provider
// array anywhere in this component. category-specific differences
// (which fetch fn, which fields a card shows) are the only thing that
// varies; the city list, search box, loading/empty/error states, and
// pagination are identical across all three so adding a new city is a
// data-only change (Part 2/13 of the spec) — no frontend edit needed.

const CATEGORY_CONFIG = {
  doctors: { icon: Stethoscope, label: 'Doctors', placeholder: 'Search by doctor name, specialty, or hospital…', fetch: searchDiscoveryDoctors, resultsKey: 'doctors' },
  hospitals: { icon: Building2, label: 'Hospitals', placeholder: 'Search by hospital name, specialty, or area…', fetch: searchDiscoveryHospitals, resultsKey: 'facilities' },
  labs: { icon: FlaskConical, label: 'Labs & Tests', placeholder: 'Search by lab name or test (e.g. "thyroid", "CBC")…', fetch: searchDiscoveryLabs, resultsKey: 'facilities' },
};

// "Registration Verified" (status === 'verified') means NMC/registry AND an
// official provider directory independently agree — a materially stronger
// claim than "Provider Verified" (confirmed only via the provider's own
// official directory, with no independent registration cross-check). Never
// label the latter with a bare "Verified" — that implies the former.
function VerificationBadge({ status }) {
  if (status === 'verified') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
        <ShieldCheck className="h-3 w-3" /> Registration Verified
      </span>
    );
  }
  if (status === 'provider_verified') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 border border-blue-200">
        <CheckCircle2 className="h-3 w-3" /> Provider Verified
      </span>
    );
  }
  return null;
}

function SourceFootnote({ sourceName, sourceUrl, lastVerifiedAt }) {
  if (!sourceName) return null;
  return (
    <div className="mt-2.5 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
      <span>
        Source: {sourceUrl ? (
          <a href={sourceUrl} target="_blank" rel="noreferrer" className="text-slate-500 hover:text-[#0FA87A] hover:underline inline-flex items-center gap-0.5">
            {sourceName} <ExternalLink className="h-2.5 w-2.5" />
          </a>
        ) : sourceName}
      </span>
      {/* "Checked", not "Verified" — this footnote renders for every record
          regardless of verificationStatus, so it must never imply a
          stronger claim than "we looked at this source on this date". */}
      {lastVerifiedAt && <span>Checked {new Date(lastVerifiedAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}</span>}
    </div>
  );
}

function DoctorCard({ d }) {
  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-bold text-slate-900 text-sm">{d.fullName}</h3>
          <p className="text-xs text-slate-600 mt-0.5">{d.specialty?.canonicalName}{d.subSpecialty ? ` · ${d.subSpecialty}` : ''}</p>
        </div>
        <VerificationBadge status={d.verificationStatus} />
      </div>
      {d.qualifications && <p className="text-[11px] text-slate-500 mt-1.5">{d.qualifications}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
        {typeof d.experienceYears === 'number' && <span>{d.experienceYears}+ yrs experience</span>}
        {(d.facility?.officialName || d.facilityNameRaw) && <span className="flex items-center gap-1"><Building2 className="h-3 w-3" /> {d.facility?.officialName || d.facilityNameRaw}</span>}
        {(d.locality || d.city?.displayName) && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {[d.locality, d.city?.displayName].filter(Boolean).join(', ')}</span>}
      </div>
      {d.languages?.length > 0 && <p className="text-[11px] text-slate-400 mt-1.5">Languages: {d.languages.join(', ')}</p>}
      {d.profileUrl && (
        <a href={d.profileUrl} target="_blank" rel="noreferrer" className="mt-2.5 inline-flex items-center gap-1 text-xs font-bold text-[#0FA87A] hover:underline">
          View full profile <ExternalLink className="h-3 w-3" />
        </a>
      )}
      <SourceFootnote sourceName={d.source?.name} sourceUrl={d.source?.url} lastVerifiedAt={d.lastVerifiedAt} />
    </div>
  );
}

function FacilityCard({ f, matchedTests }) {
  const offerings = f.testOfferings;
  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-bold text-slate-900 text-sm">{f.officialName}</h3>
          {f.parentOrganization && f.parentOrganization !== f.officialName && <p className="text-xs text-slate-500 mt-0.5">{f.parentOrganization}</p>}
        </div>
        <VerificationBadge status={f.verificationStatus} />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
        {(f.locality || f.city?.displayName) && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {[f.locality, f.city?.displayName].filter(Boolean).join(', ')}</span>}
        {f.emergencyAvailable === true && <span className="text-rose-600 font-semibold">24/7 Emergency</span>}
        {f.nablAccredited === true && <span className="text-blue-600 font-semibold">NABL Accredited{f.nablCertificateNumber ? ` (${f.nablCertificateNumber})` : ''}</span>}
        {f.homeCollectionAvailable === true && <span>Home sample collection available</span>}
      </div>
      {f.specialtiesOffered?.length > 0 && <p className="text-[11px] text-slate-400 mt-1.5">{f.specialtiesOffered.slice(0, 5).join(' · ')}</p>}
      {offerings?.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {offerings.map((o) => (
            <span key={o.id} className="inline-flex items-center gap-1 rounded-lg bg-slate-50 border border-slate-200 px-2 py-1 text-[11px] text-slate-700">
              {o.test.canonicalName}{o.price ? ` · ₹${o.price}` : ''}
            </span>
          ))}
        </div>
      )}
      {f.website && (
        <a href={f.website} target="_blank" rel="noreferrer" className="mt-2.5 inline-flex items-center gap-1 text-xs font-bold text-[#0FA87A] hover:underline">
          Visit website <ExternalLink className="h-3 w-3" />
        </a>
      )}
      <SourceFootnote sourceName={f.source?.name} sourceUrl={f.source?.url} lastVerifiedAt={f.lastVerifiedAt} />
    </div>
  );
}

function ResultSkeleton() {
  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 animate-pulse space-y-2.5">
      <div className="h-4 w-2/5 bg-slate-100 rounded" />
      <div className="h-3 w-1/3 bg-slate-100 rounded" />
      <div className="h-3 w-3/5 bg-slate-100 rounded" />
    </div>
  );
}

export default function DiscoverySearchPage({ category }) {
  const config = CATEGORY_CONFIG[category];
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('query') || '');
  const [cities, setCities] = useState([]);
  const [cityDropdownOpen, setCityDropdownOpen] = useState(false);
  const [selectedCity, setSelectedCity] = useState(null); // DiscoveryCity object or null
  const [isLoading, setIsLoading] = useState(false);
  const [errorState, setErrorState] = useState(null);
  const [result, setResult] = useState(null); // raw API response
  const [page, setPage] = useState(1);

  // Real city list, straight from Postgres — adding a city is a data
  // insert, never a change here.
  useEffect(() => {
    listDiscoveryCities().then(setCities).catch(() => setCities([]));
  }, []);

  // Resolve the ?location= the Home page sent (e.g. "Delhi, India") to a
  // real DiscoveryCity once the list has loaded.
  useEffect(() => {
    if (!cities.length) return;
    const locationParam = searchParams.get('location');
    if (!locationParam) return;
    const needle = locationParam.split(',')[0].trim().toLowerCase();
    const match = cities.find((c) => c.displayName.toLowerCase() === needle || c.canonicalName.toLowerCase() === needle);
    if (match) setSelectedCity(match);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cities]);

  const runSearch = useCallback((p = 1) => {
    if (!selectedCity) {
      setResult(null);
      return;
    }
    setIsLoading(true);
    setErrorState(null);
    config.fetch({ q: query || undefined, city: selectedCity.canonicalName, page: p, limit: 12 })
      .then((data) => { setResult(data); setPage(p); })
      .catch((err) => setErrorState(err.response?.data?.message || 'Unable to reach the Zoheaca search service.'))
      .finally(() => setIsLoading(false));
  }, [selectedCity, query, config]);

  useEffect(() => {
    if (selectedCity) runSearch(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCity]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSearchParams({ query, location: selectedCity ? selectedCity.displayName : '' });
    runSearch(1);
  };

  const items = result?.[config.resultsKey] || [];
  const Icon = config.icon;

  return (
    <div className="min-h-screen bg-slate-50">
      <PatientNavbar />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 pb-16">
        <div className="flex items-center gap-2.5 mb-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-[#0FA87A]">
            <Icon className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">{config.label}</h1>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={config.placeholder}
              className="w-full h-12 pl-10 pr-4 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#0FA87A] focus:ring-2 focus:ring-[#0FA87A]/15 outline-none transition"
            />
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setCityDropdownOpen((v) => !v)}
              className="h-12 px-4 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 flex items-center gap-2 min-w-[180px] justify-between hover:border-slate-300 transition"
            >
              <span className="flex items-center gap-1.5 truncate">
                <MapPin className="h-4 w-4 text-slate-400" />
                {selectedCity ? selectedCity.displayName : 'Select a city'}
              </span>
              <ChevronDown className="h-4 w-4 text-slate-400" />
            </button>
            {cityDropdownOpen && (
              <div className="absolute z-20 mt-1.5 w-full min-w-[200px] rounded-xl border border-slate-200 bg-white shadow-lg py-1.5 max-h-64 overflow-y-auto">
                {cities.length === 0 && <div className="px-3.5 py-2 text-xs text-slate-400">Loading cities…</div>}
                {cities.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => { setSelectedCity(c); setCityDropdownOpen(false); }}
                    className="w-full text-left px-3.5 py-2 text-sm text-slate-700 hover:bg-emerald-50 hover:text-[#0FA87A] transition-colors"
                  >
                    {c.displayName}{c.state ? `, ${c.state}` : ''}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            className="h-12 px-6 rounded-xl bg-[#0FA87A] hover:bg-[#0c8e66] text-white font-bold text-sm shadow-sm transition-all"
          >
            Search
          </button>
        </form>

        {!selectedCity ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
            <MapPin className="h-8 w-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-600">Select a city to see nearby providers</p>
          </div>
        ) : isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {Array.from({ length: 6 }).map((_, i) => <ResultSkeleton key={i} />)}
          </div>
        ) : errorState ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 py-10 text-center px-6">
            <AlertCircle className="h-7 w-7 text-rose-500 mx-auto mb-2" />
            <p className="text-sm font-semibold text-rose-700">{errorState}</p>
            <button onClick={() => runSearch(page)} className="mt-3 text-xs font-bold text-rose-700 hover:underline">Try again</button>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
            <Inbox className="h-8 w-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-600">
              {result?.message || `No verified ${config.label.toLowerCase()} found${query ? ` for "${query}"` : ''} in ${selectedCity.displayName} yet.`}
            </p>
            <p className="text-xs text-slate-400 mt-1">We only show providers we can verify — coverage for this city/search is still growing.</p>
          </div>
        ) : (
          <>
            <p className="text-xs text-slate-500 mb-3">{result.total} result{result.total === 1 ? '' : 's'} in {selectedCity.displayName}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {items.map((item) => (
                category === 'doctors'
                  ? <DoctorCard key={item.id} d={item} />
                  : <FacilityCard key={item.id} f={item} />
              ))}
            </div>
            {result.totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-6">
                <button disabled={page <= 1} onClick={() => runSearch(page - 1)} className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 disabled:opacity-40">Prev</button>
                <span className="text-xs text-slate-500">Page {page} of {result.totalPages}</span>
                <button disabled={page >= result.totalPages} onClick={() => runSearch(page + 1)} className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 disabled:opacity-40">Next</button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
