import React, { useState, useEffect, useCallback } from 'react';
import { X, Bell, CheckCheck, Building2, FlaskConical, AlertTriangle, UserCheck, CreditCard, MessageSquare, Loader2 } from 'lucide-react';
import { listNotifications, markNotificationRead, markAllNotificationsRead } from '../../../api/notifications';

const CATEGORY_ICON = {
  appointment: UserCheck,
  medical: FlaskConical,
  billing: CreditCard,
  account: Building2,
  system: AlertTriangle,
  message: MessageSquare,
};

const CATEGORY_LABEL = {
  appointment: 'Appointments',
  medical: 'Medical',
  billing: 'Billing',
  account: 'Account',
  system: 'System',
  message: 'Messages',
};

function timeAgo(dateString) {
  const diffMs = Date.now() - new Date(dateString).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  const days = Math.floor(hrs / 24);
  return `${days} day${days > 1 ? 's' : ''} ago`;
}

export default function HospitalNotificationDrawer({ isOpen, onClose }) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeFilter, setActiveFilter] = useState('All');

  const fetchNotifications = useCallback(() => {
    setLoading(true);
    setError(null);
    listNotifications({ limit: 30 })
      .then((res) => setNotifications(res.notifications || []))
      .catch(() => setError('Unable to load notifications'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (isOpen) fetchNotifications();
  }, [isOpen, fetchNotifications]);

  if (!isOpen) return null;

  const unreadCount = notifications.filter((n) => !n.readAt).length;

  const handleMarkAllRead = () => {
    markAllNotificationsRead()
      .then(() => setNotifications((prev) => prev.map((n) => ({ ...n, readAt: n.readAt || new Date().toISOString() }))))
      .catch(() => {});
  };

  const handleItemClick = (item) => {
    if (!item.readAt) {
      markNotificationRead(item._id)
        .then(() => setNotifications((prev) => prev.map((n) => (n._id === item._id ? { ...n, readAt: new Date().toISOString() } : n))))
        .catch(() => {});
    }
  };

  const categories = ['All', 'Unread', ...Array.from(new Set(notifications.map((n) => n.category)))];

  const filtered = activeFilter === 'All'
    ? notifications
    : activeFilter === 'Unread'
    ? notifications.filter((n) => !n.readAt)
    : notifications.filter((n) => n.category === activeFilter);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity" onClick={onClose} />

      <div className="fixed inset-y-0 right-0 flex max-w-full pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl border-l border-slate-200 flex flex-col animate-in slide-in-from-right duration-200">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 bg-slate-50/70">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                <Bell className="h-4 w-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900">Hospital Notifications</h3>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                      {unreadCount} new
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500">Real-time alerts and operational logs</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Filter Bar & Action */}
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-2.5 bg-white text-xs">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveFilter(cat)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium capitalize transition-colors whitespace-nowrap ${
                    activeFilter === cat
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {CATEGORY_LABEL[cat] || cat}
                </button>
              ))}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="flex items-center gap-1 text-[11px] font-medium text-emerald-600 hover:text-emerald-800 whitespace-nowrap"
              >
                <CheckCheck className="h-3 w-3" /> Mark all read
              </button>
            )}
          </div>

          {/* List */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 p-3 space-y-1">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-16 text-slate-400 gap-2">
                <Loader2 className="h-5 w-5 animate-spin" />
                <p className="text-xs">Loading notifications…</p>
              </div>
            ) : error ? (
              <div className="flex flex-col items-center justify-center py-16 text-center gap-2 px-6">
                <AlertTriangle className="h-5 w-5 text-rose-500" />
                <p className="text-xs text-slate-600">{error}</p>
                <button onClick={fetchNotifications} className="text-[11px] font-semibold text-emerald-600 hover:text-emerald-800">
                  Retry
                </button>
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center gap-1 px-6">
                <Bell className="h-6 w-6 text-slate-300 mb-1" />
                <p className="text-xs font-medium text-slate-500">No notifications</p>
                <p className="text-[11px] text-slate-400">You&apos;re all caught up.</p>
              </div>
            ) : (
              filtered.map((item) => {
                const Icon = CATEGORY_ICON[item.category] || AlertTriangle;
                const unread = !item.readAt;
                const urgent = item.priority === 'urgent';
                const warning = item.priority === 'high';
                return (
                  <button
                    key={item._id}
                    onClick={() => handleItemClick(item)}
                    className={`flex w-full items-start gap-3 rounded-lg p-3 text-left transition-colors ${
                      unread ? 'bg-emerald-50/40 border border-emerald-100/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div
                      className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg mt-0.5 ${
                        urgent
                          ? 'bg-amber-100 text-amber-700'
                          : warning
                          ? 'bg-amber-50 text-amber-600'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-xs font-semibold text-slate-900 leading-tight truncate">
                          {item.title}
                        </p>
                        <span className="text-[10px] text-slate-400 whitespace-nowrap">{timeAgo(item.createdAt)}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-600 leading-relaxed">{item.message}</p>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-medium text-slate-500 capitalize">
                          {CATEGORY_LABEL[item.category] || item.category}
                        </span>
                        {unread && (
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-600"></span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
