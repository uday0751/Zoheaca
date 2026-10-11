import React, { useState, useEffect } from 'react';
import AdminLayout from './AdminLayout';
import AdminLoadingState from './components/AdminLoadingState';
import AdminErrorState from './components/AdminErrorState';
import AdminEmptyState from './components/AdminEmptyState';
import { listAllReviewsAsAdmin, moderateReview } from '../../api/reviews';
import { listAdminContent, createAdminContent, updateAdminContent, archiveAdminContent } from '../../api/content';
import { listAdminAuditLogs } from '../../api/adminPg';
import { FileCode, FileText, Layers, Stethoscope, MapPin, Star, History, Check, X, ShieldCheck, Plus, Archive } from 'lucide-react';

// This page used to be a fully client-side CMS mock — a content library,
// service catalogue, specialty/location directories, review moderation,
// and a publishing-activity log — all backed by nothing but local React
// state (data/contentServicesData.js). None of it persisted anywhere, and
// approving/rejecting a "review" or "publishing" a "page" did nothing
// real. A real Review model powers Reviews & Moderation, and a real
// ContentItem model (Phase 2) now powers Content Library + Publishing
// Activity, all for real. No service-catalogue/specialty/location
// directory model exists in PostgreSQL — those tabs stay an honest "not
// available yet" state rather than fabricate one.
const TABS = [
  { id: 'library', label: 'Content Library', icon: FileText },
  { id: 'services', label: 'Service Catalogue', icon: Layers },
  { id: 'specialties', label: 'Specialties', icon: Stethoscope },
  { id: 'locations', label: 'Locations', icon: MapPin },
  { id: 'reviews', label: 'Reviews & Moderation', icon: Star },
  { id: 'activity', label: 'Publishing Activity', icon: History },
];

const EMPTY_COPY = {
  services: 'A service-catalogue model doesn’t exist yet. This tab will manage the platform’s real service listings once that backend is built.',
  specialties: 'Specialties are currently just free text on each doctor’s profile — there’s no separate specialty-directory model to manage here yet.',
  locations: 'There’s no city/location-directory model yet beyond what’s already on each organization’s profile.',
};

const CONTENT_TYPES = ['page', 'banner', 'announcement', 'faq'];

function ContentLibraryTab() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ type: 'faq', title: '', body: '' });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listAdminContent();
      setItems(data.items || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      await createAdminContent({ type: form.type, title: form.title, body: form.body });
      setForm({ type: 'faq', title: '', body: '' });
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create this item.');
    } finally {
      setSaving(false);
    }
  };

  const setStatus = async (id, status) => {
    try {
      await updateAdminContent(id, { status });
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update status.');
    }
  };

  const handleArchive = async (id) => {
    try {
      await archiveAdminContent(id);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not archive this item.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-500">Real content items, persisted to PostgreSQL — drafts, published copy, and archives.</p>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700"
        >
          {showForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          {showForm ? 'Cancel' : 'New Item'}
        </button>
      </div>

      {error && <p className="text-xs text-rose-600">{error}</p>}

      {showForm && (
        <form onSubmit={handleCreate} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
          <div className="grid grid-cols-2 gap-3">
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
            >
              {CONTENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Title"
              required
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <textarea
            value={form.body}
            onChange={(e) => setForm({ ...form, body: e.target.value })}
            placeholder="Body"
            rows={3}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
          />
          <button type="submit" disabled={saving} className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50">
            {saving ? 'Saving…' : 'Create Draft'}
          </button>
        </form>
      )}

      {loading ? (
        <AdminLoadingState message="Loading content..." />
      ) : items.length === 0 ? (
        <AdminEmptyState icon={FileText} title="No content yet" description="Create the first content item above." />
      ) : (
        <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
          {items.map((item) => (
            <div key={item._id} className="flex items-center justify-between p-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-500">{item.type}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${item.status === 'published' ? 'bg-emerald-50 text-emerald-700' : item.status === 'archived' ? 'bg-slate-100 text-slate-500' : 'bg-amber-50 text-amber-700'}`}>
                    {item.status}
                  </span>
                  <p className="text-sm font-bold text-slate-900">{item.title}</p>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">by {item.author?.name || 'Admin'}</p>
              </div>
              <div className="flex items-center gap-2">
                {item.status !== 'published' && item.status !== 'archived' && (
                  <button onClick={() => setStatus(item._id, 'published')} className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-50">
                    <Check className="h-3 w-3" /> Publish
                  </button>
                )}
                {item.status !== 'archived' && (
                  <button onClick={() => handleArchive(item._id)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-50">
                    <Archive className="h-3 w-3" /> Archive
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function PublishingActivityTab() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([
      listAdminAuditLogs({ action: 'create_content', limit: 20 }),
      listAdminAuditLogs({ action: 'update_content', limit: 20 }),
      listAdminAuditLogs({ action: 'archive_content', limit: 20 }),
    ])
      .then(([a, b, c]) => {
        if (cancelled) return;
        const all = [...(a.logs || []), ...(b.logs || []), ...(c.logs || [])]
          .sort((x, y) => new Date(y.createdAt) - new Date(x.createdAt));
        setLogs(all);
      })
      .catch((err) => { if (!cancelled) setError(err.response?.data?.message || 'Unable to load activity.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  if (loading) return <p className="p-6 text-center text-xs text-slate-500">Loading activity…</p>;
  if (error) return <p className="p-6 text-center text-xs text-rose-600">{error}</p>;
  if (!logs.length) return <AdminEmptyState icon={History} title="No publishing activity yet" description="Content changes will appear here as they happen." />;

  return (
    <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
      {logs.map((log) => (
        <div key={log.id} className="flex items-center justify-between p-4">
          <p className="text-xs text-slate-700">{log.description}</p>
          <p className="text-[11px] text-slate-400">{new Date(log.createdAt).toLocaleString()}</p>
        </div>
      ))}
    </div>
  );
}

const REVIEW_STATUS_FILTERS = ['pending', 'approved', 'rejected'];

function ReviewsModerationTab() {
  const [statusFilter, setStatusFilter] = useState('pending');
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actingId, setActingId] = useState(null);
  const [actionError, setActionError] = useState(null);

  const load = () => {
    setLoading(true);
    setError(null);
    listAllReviewsAsAdmin({ status: statusFilter, limit: 50 })
      .then((data) => setReviews(data.reviews || []))
      .catch((err) => {
        setError(err.response?.data?.message || 'Unable to load reviews.');
        setReviews([]);
      })
      .finally(() => setLoading(false));
  };

  useEffect(load, [statusFilter]);

  const handleModerate = async (id, status) => {
    setActionError(null);
    setActingId(id);
    try {
      await moderateReview(id, status);
      load();
    } catch (err) {
      setActionError(err.response?.data?.message || 'Could not update this review.');
    } finally {
      setActingId(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1.5">
        {REVIEW_STATUS_FILTERS.map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all ${
              statusFilter === s ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {actionError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700">
          {actionError}
        </div>
      )}

      {loading ? (
        <AdminLoadingState message="Loading reviews..." />
      ) : error ? (
        <AdminErrorState message={error} onRetry={load} />
      ) : reviews.length === 0 ? (
        <AdminEmptyState
          icon={Star}
          title={`No ${statusFilter} reviews`}
          description={`There are no ${statusFilter} reviews right now.`}
        />
      ) : (
        <div className="space-y-2.5">
          {reviews.map((rev) => (
            <div key={rev.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-0.5 text-amber-400">
                      {[...Array(rev.rating)].map((_, i) => (
                        <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                    <span className="text-xs font-bold text-slate-800">{rev.patient?.name || 'Patient'}</span>
                    <span className="text-xs text-slate-400">reviewing</span>
                    <span className="text-xs font-bold text-slate-800">{rev.doctor?.name || 'Doctor'}</span>
                  </div>
                  {rev.body && <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{rev.body}</p>}
                  <p className="mt-1.5 text-[11px] text-slate-400">
                    {rev.organization?.name} · {new Date(rev.createdAt).toLocaleDateString()}
                  </p>
                </div>
                {statusFilter === 'pending' && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => handleModerate(rev.id, 'approved')}
                      disabled={actingId === rev.id}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <Check className="h-3.5 w-3.5" /> Approve
                    </button>
                    <button
                      onClick={() => handleModerate(rev.id, 'rejected')}
                      disabled={actingId === rev.id}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      <X className="h-3.5 w-3.5" /> Reject
                    </button>
                  </div>
                )}
                {statusFilter !== 'pending' && (
                  <span
                    className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                      statusFilter === 'approved' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    <ShieldCheck className="h-3 w-3" /> {statusFilter}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminContent() {
  const [activeTab, setActiveTab] = useState('library');

  return (
    <AdminLayout activeTitle="Content & Services">
      <div className="space-y-4 pb-12">
        <div className="flex items-center gap-3 p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 border border-amber-100 shadow-2xs">
            <FileCode className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">Content &amp; Services</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Content Library, Publishing Activity, and Review Moderation are real and PostgreSQL-backed. Service catalogue and specialty/location directories aren't available yet.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto p-1.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
          {TABS.map((tab) => {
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
              </button>
            );
          })}
        </div>

        {activeTab === 'reviews' ? (
          <ReviewsModerationTab />
        ) : activeTab === 'library' ? (
          <ContentLibraryTab />
        ) : activeTab === 'activity' ? (
          <PublishingActivityTab />
        ) : (
          <AdminEmptyState
            icon={TABS.find((t) => t.id === activeTab)?.icon || FileCode}
            title="Not available yet"
            description={EMPTY_COPY[activeTab]}
          />
        )}
      </div>
    </AdminLayout>
  );
}
