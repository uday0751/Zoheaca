import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { listNotifications, markAllNotificationsRead, markNotificationRead } from '../api/notifications';
import PatientLayout from './patient/PatientLayout';
import DoctorLayout from './doctor/DoctorLayout';
import HospitalLayout from './hospital/HospitalLayout';
import AdminLayout from './admin/AdminLayout';

const PAGE_SIZE = 12;
const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'appointment', label: 'Appointments' },
  { key: 'medical', label: 'Medical' },
  { key: 'billing', label: 'Billing' },
  { key: 'account', label: 'Account' },
];
const CATEGORY_STYLE = {
  appointment: { icon: 'calendar_month', color: 'bg-primary/15 text-primary' },
  medical: { icon: 'clinical_notes', color: 'bg-secondary/15 text-secondary' },
  billing: { icon: 'receipt_long', color: 'bg-warning/15 text-warning' },
  account: { icon: 'manage_accounts', color: 'bg-primary/15 text-primary' },
  system: { icon: 'info', color: 'bg-surface-container-highest text-on-surface-variant' },
};
const DETAIL_LABELS = {
  date: 'Date', timeSlot: 'Time', status: 'Status', patientName: 'Patient', doctorName: 'Doctor',
  hospitalName: 'Facility', diagnosis: 'Diagnosis', medicinesCount: 'Medicines', fileName: 'Document',
  documentType: 'Document type', totalAmount: 'Amount', invoiceStatus: 'Invoice status', dueDate: 'Due date',
  specialty: 'Specialty', clinicName: 'Clinic', staffRole: 'Staff role', facilityName: 'Facility',
};

function formatRelativeTime(value) {
  const date = new Date(value);
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

function detailValue(key, value) {
  if (value === null || value === undefined || value === '') return null;
  if (key === 'totalAmount') return `₹${Number(value).toLocaleString()}`;
  if (key === 'dueDate') return new Date(value).toLocaleDateString();
  if (Array.isArray(value)) return value.join(', ');
  return String(value);
}

export default function NotificationsPage() {
  const { user } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ notifications: [], total: 0, unreadCount: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const Layout = useMemo(() => {
    if (user?.role === 'patient') return PatientLayout;
    if (user?.role === 'doctor') return DoctorLayout;
    if (user?.role === 'admin') return AdminLayout;
    return HospitalLayout;
  }, [user?.role]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await listNotifications({
        page, limit: PAGE_SIZE,
        unread: filter === 'unread' ? true : undefined,
        category: !['all', 'unread'].includes(filter) ? filter : undefined,
      });
      setData(result);
      if (result.page !== page) setPage(result.page);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load notifications.');
    } finally {
      setLoading(false);
    }
  }, [filter, page]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => setPage(1), [filter]);

  const markRead = async (notification) => {
    if (!notification.readAt) {
      await markNotificationRead(notification._id);
      setData((current) => ({
        ...current,
        unreadCount: Math.max(0, current.unreadCount - 1),
        notifications: current.notifications.map((item) => item._id === notification._id ? { ...item, readAt: new Date().toISOString() } : item),
      }));
      window.dispatchEvent(new Event('notifications:updated'));
    }
  };

  const markAll = async () => {
    await markAllNotificationsRead();
    await load();
    window.dispatchEvent(new Event('notifications:updated'));
  };

  return (
    <Layout>
      <main className="mx-auto w-full max-w-6xl p-5 lg:p-8">
        <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div><span className="text-caption-label uppercase tracking-widest text-primary">Communication center</span><h1 className="mt-2 text-h1-mobile text-on-surface">Notifications</h1><p className="mt-1 text-body-sm text-on-surface-variant">Updates tailored to your {user?.role} account, with the details needed to act.</p></div>
          <button onClick={markAll} disabled={!data.unreadCount} className="rounded-lg border border-border px-4 py-2 text-body-sm font-semibold text-on-surface hover:bg-surface-container disabled:opacity-40">Mark all as read</button>
        </div>

        <div className="rounded-2xl border border-border bg-surface-container-low">
          <div className="flex gap-1 overflow-x-auto border-b border-border p-3">
            {FILTERS.map((item) => <button key={item.key} onClick={() => setFilter(item.key)} className={`whitespace-nowrap rounded-lg px-3 py-2 text-body-sm font-semibold ${filter === item.key ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:bg-surface-container-highest'}`}>{item.label}{item.key === 'unread' && data.unreadCount > 0 ? ` (${data.unreadCount})` : ''}</button>)}
          </div>

          {error && <div className="m-4 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-body-sm text-destructive">{error}</div>}
          {loading ? <div className="flex h-64 items-center justify-center text-body-sm text-on-surface-variant">Loading notifications…</div> : data.notifications.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center text-center"><span className="material-symbols-outlined text-[42px] text-on-surface-variant">notifications_none</span><p className="mt-2 font-semibold text-on-surface">You’re all caught up</p><p className="text-body-sm text-on-surface-variant">No notifications in this view.</p></div>
          ) : <div className="divide-y divide-border">
            {data.notifications.map((notification) => {
              const style = CATEGORY_STYLE[notification.category] || CATEGORY_STYLE.system;
              const details = Object.entries(notification.details || {}).filter(([key, value]) => DETAIL_LABELS[key] && detailValue(key, value));
              return <article key={notification._id} onClick={() => markRead(notification)} className={`relative flex gap-4 p-4 transition-colors hover:bg-surface-container/60 sm:p-5 ${notification.readAt ? '' : 'bg-primary/[0.04]'}`}>
                {!notification.readAt && <span className="absolute right-4 top-5 h-2 w-2 rounded-full bg-primary" />}
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${style.color}`}><span className="material-symbols-outlined text-[22px]">{style.icon}</span></div>
                <div className="min-w-0 flex-1 pr-4">
                  <div className="flex flex-wrap items-center gap-2"><h2 className="text-body-default font-semibold text-on-surface">{notification.title}</h2>{notification.priority === 'urgent' || notification.priority === 'high' ? <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-[10px] font-bold uppercase text-destructive">{notification.priority}</span> : null}<span className="text-caption-label text-on-surface-variant">{formatRelativeTime(notification.createdAt)}</span></div>
                  <p className="mt-1 text-body-sm leading-6 text-on-surface-variant">{notification.message}</p>
                  {details.length > 0 && <dl className="mt-3 grid grid-cols-2 gap-x-5 gap-y-2 rounded-xl bg-surface-container px-3 py-2.5 md:grid-cols-4">{details.map(([key, value]) => <div key={key} className="min-w-0"><dt className="text-[10px] uppercase tracking-wide text-on-surface-variant">{DETAIL_LABELS[key]}</dt><dd className="truncate text-caption-label font-semibold capitalize text-on-surface">{detailValue(key, value)}</dd></div>)}</dl>}
                  <div className="mt-3 flex items-center gap-3">{notification.actor?.name && <span className="text-caption-label text-on-surface-variant">From {notification.actor.name}</span>}{notification.actionUrl && <button onClick={async (event) => { event.stopPropagation(); await markRead(notification); navigate(notification.actionUrl); }} className="text-caption-label font-semibold text-primary hover:underline">View details →</button>}</div>
                </div>
              </article>;
            })}
          </div>}

          <footer className="flex items-center justify-between border-t border-border px-4 py-3"><p className="text-caption-label text-on-surface-variant">{data.total} notification{data.total === 1 ? '' : 's'}</p><div className="flex items-center gap-2"><button onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page <= 1 || loading} className="rounded-lg border border-border px-3 py-1.5 text-caption-label font-semibold text-on-surface disabled:opacity-40">Previous</button><span className="text-caption-label text-on-surface-variant">Page {page} of {data.totalPages}</span><button onClick={() => setPage((value) => Math.min(data.totalPages, value + 1))} disabled={page >= data.totalPages || loading} className="rounded-lg border border-border px-3 py-1.5 text-caption-label font-semibold text-on-surface disabled:opacity-40">Next</button></div></footer>
        </div>
      </main>
    </Layout>
  );
}
