import React, { useEffect, useState } from 'react';
import {
  Bell,
  X,
  CheckCheck,
  AlertTriangle,
  Building2,
  Stethoscope,
  Shield,
  Clock,
} from 'lucide-react';
import {
  listNotifications,
  markAllNotificationsRead,
} from '../../../api/notifications';

function timeAgo(iso) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export default function AdminNotificationDrawer({ isOpen, onClose, onShowToast }) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    listNotifications({ limit: 30 })
      .then((data) => {
        if (cancelled) return;
        setNotifications(data.notifications || []);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [isOpen]);

  if (!isOpen) return null;

  const unreadCount = notifications.filter((n) => !n.readAt).length;

  const markAllRead = async () => {
    setMarkingAll(true);
    try {
      await markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, readAt: n.readAt || new Date().toISOString() })));
      if (onShowToast) onShowToast('All notifications marked as read.');
    } catch (err) {
      if (onShowToast) onShowToast(err.response?.data?.message || 'Could not mark notifications as read.');
    } finally {
      setMarkingAll(false);
    }
  };

  const getIcon = (category) => {
    switch (category) {
      case 'appointment':
      case 'medical':
        return <Stethoscope className="h-4 w-4 text-emerald-600" />;
      case 'billing':
      case 'account':
        return <Building2 className="h-4 w-4 text-amber-600" />;
      case 'system':
        return <Shield className="h-4 w-4 text-rose-600" />;
      default:
        return <Bell className="h-4 w-4 text-blue-600" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white border-l border-slate-200 shadow-2xl flex flex-col animate-in slide-in-from-right duration-200">

          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-[#D97706]">
                <Bell className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                  Admin Notifications
                </h3>
                <p className="text-[11px] text-slate-400">
                  {unreadCount} unread system &amp; operational alerts
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  onClick={markAllRead}
                  disabled={markingAll}
                  className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 transition-colors disabled:opacity-60"
                >
                  <CheckCheck className="h-3 w-3" />
                  Mark all read
                </button>
              )}
              <button
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-4 divide-y divide-slate-100">
            {loading ? (
              <div className="py-16 text-center text-xs text-slate-400">Loading notifications&hellip;</div>
            ) : error ? (
              <div className="py-16 text-center text-xs text-rose-600 flex flex-col items-center gap-2">
                <AlertTriangle className="h-5 w-5" />
                {error}
              </div>
            ) : notifications.length === 0 ? (
              <div className="py-16 text-center text-xs text-slate-400">
                No notifications to display.
              </div>
            ) : (
              notifications.map((item) => (
                <div
                  key={item.id}
                  className={`p-3 rounded-xl transition-all ${
                    !item.readAt ? 'bg-amber-50/40 border border-amber-100/80 mb-2' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white border border-slate-200 shadow-2xs">
                      {getIcon(item.category)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {item.title}
                        </p>
                        {!item.readAt && (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-[#D97706]" />
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                        {item.message}
                      </p>
                      <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {timeAgo(item.createdAt)}
                        </span>
                        <span className="font-semibold text-amber-700 uppercase tracking-wider">
                          {item.category}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-slate-100 bg-slate-50/80 flex items-center justify-between">
            <span className="text-[11px] text-slate-500">Live platform alerts stream</span>
            <button
              onClick={onClose}
              className="text-xs font-semibold text-amber-700 hover:text-amber-800"
            >
              Dismiss
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}
