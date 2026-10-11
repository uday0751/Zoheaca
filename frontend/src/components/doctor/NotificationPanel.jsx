import React, { useEffect, useState } from 'react';
import { Bell, CheckCircle2, Clock, FileText, AlertCircle, MessageSquare, X } from 'lucide-react';
import { listNotifications, markNotificationRead, markAllNotificationsRead } from '../../api/notifications';

const CATEGORY_ICON = {
  appointment: Clock,
  document: FileText,
  message: MessageSquare,
  security: AlertCircle,
  payment: CheckCircle2,
  system: Bell,
};

function timeAgo(dateStr) {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min${mins === 1 ? '' : 's'} ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}

export default function NotificationPanel({ isOpen, onClose, onUnreadCountChange }) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    listNotifications({ limit: 10 })
      .then((res) => {
        if (cancelled) return;
        setNotifications(res.notifications || []);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.response?.data?.message || 'Unable to load notifications.');
        setNotifications([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const unreadCount = notifications.filter((n) => !n.readAt).length;

  const handleMarkRead = async (id) => {
    try {
      const updated = await markNotificationRead(id);
      setNotifications((prev) => prev.map((n) => (n._id === id ? updated : n)));
      onUnreadCountChange?.();
    } catch {
      // Non-fatal — the notification just stays marked unread in the UI.
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, readAt: n.readAt || new Date().toISOString() })));
      onUnreadCountChange?.();
    } catch {
      // Non-fatal — leave the list as-is if the call fails.
    }
    onClose();
  };

  return (
    <div className="absolute right-0 top-12 z-50 w-80 sm:w-96 rounded-xl border border-slate-200 bg-white shadow-2xl animate-in fade-in slide-in-from-top-2 duration-150 text-xs">
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-emerald-600" />
          <h4 className="font-bold text-slate-900">Clinical Notifications</h4>
          {unreadCount > 0 && (
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
              {unreadCount} New
            </span>
          )}
        </div>
        <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
        {loading ? (
          <div className="p-6 text-center text-slate-500">Loading notifications…</div>
        ) : error ? (
          <div className="p-6 text-center text-rose-600">{error}</div>
        ) : notifications.length === 0 ? (
          <div className="p-6 text-center text-slate-500">You're all caught up.</div>
        ) : (
          notifications.map((n) => {
            const Icon = CATEGORY_ICON[n.category] || Bell;
            const unread = !n.readAt;
            return (
              <button
                key={n._id}
                onClick={() => unread && handleMarkRead(n._id)}
                className={`w-full text-left p-3.5 flex gap-3 transition-colors ${unread ? 'bg-emerald-50/40 hover:bg-emerald-50' : 'bg-white hover:bg-slate-50'}`}
              >
                <div className="mt-0.5 flex-shrink-0">
                  <Icon className={`h-4 w-4 ${unread ? 'text-emerald-600' : 'text-slate-400'}`} />
                </div>
                <div className="flex-1 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-slate-900">{n.title}</p>
                    <span className="text-[10px] text-slate-400 flex-shrink-0">{timeAgo(n.createdAt)}</span>
                  </div>
                  <p className="text-slate-600 text-[11px] leading-relaxed">{n.message}</p>
                </div>
              </button>
            );
          })
        )}
      </div>

      <div className="border-t border-slate-200 bg-slate-50 p-2.5 text-center">
        <button onClick={handleMarkAllRead} className="text-xs font-semibold text-emerald-600 hover:text-emerald-700">
          Mark All as Read
        </button>
      </div>
    </div>
  );
}
