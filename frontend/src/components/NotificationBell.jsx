import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getUnreadNotificationCount } from '../api/notifications';

export default function NotificationBell() {
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);

  const refresh = useCallback(() => {
    getUnreadNotificationCount().then(setUnreadCount).catch(() => {});
  }, []);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 30000);
    window.addEventListener('notifications:updated', refresh);
    return () => {
      clearInterval(interval);
      window.removeEventListener('notifications:updated', refresh);
    };
  }, [refresh]);

  return (
    <button onClick={() => navigate('/notifications')} aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
      className="relative rounded-md p-2 text-on-surface-variant transition-colors hover:bg-surface-container">
      <span className="material-symbols-outlined text-[20px]">notifications</span>
      {unreadCount > 0 && (
        <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-white">
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      )}
    </button>
  );
}
