import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { listAdminAuditLogs, listActivityLogs } from '../../../api/adminPg';

// Same action->category/tone taxonomy AdminActivityCentre.jsx uses for the
// full audit trail — kept in sync so this dashboard preview and that page
// agree on what "security"/"billing"/"onboarding" mean for the same rows.
const CATEGORY_BY_ACTION = {
  create_hospital: 'onboarding', verify_doctor: 'onboarding', verify_hospital: 'onboarding', unverify_hospital: 'onboarding',
  update_user_access: 'security', update_staff_permissions: 'security', revoke_session: 'security',
  review_security_event: 'security', create_security_incident: 'security',
  admin_refund_payment: 'billing',
  block_appointment: 'operations', accept_appointment: 'operations', reject_appointment: 'operations',
  update_appointment_status: 'operations', view_medical_document: 'operations',
  broadcast_notification: 'operations',
};
const CATEGORY_TONE = { onboarding: 'blue', security: 'rose', billing: 'purple', operations: 'default', audit: 'amber' };
const ACTION_LABEL = (action) => action.split('_').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
// The filter pill reads "Finance" (kept from the original design) but the
// real taxonomy calls that category "billing" — map the label to the data.
const PILL_TO_CATEGORY = { all: 'all', onboarding: 'onboarding', security: 'security', finance: 'billing' };

function mapAuditLog(log) {
  const category = CATEGORY_BY_ACTION[log.action] || 'audit';
  return {
    id: log.id,
    actor: { name: log.admin?.name || 'System', role: 'admin', avatar: null },
    category, badgeTone: CATEGORY_TONE[category],
    action: ACTION_LABEL(log.action),
    target: log.targetType,
    details: log.description,
    timestamp: new Date(log.createdAt).toLocaleString(),
    createdAt: log.createdAt,
  };
}
function mapActivityLog(log) {
  const category = CATEGORY_BY_ACTION[log.action] || 'operations';
  return {
    id: log.id,
    actor: { name: log.actorName, role: log.actorRole, avatar: null },
    category, badgeTone: CATEGORY_TONE[category],
    action: ACTION_LABEL(log.action),
    target: log.targetType,
    details: log.description,
    timestamp: new Date(log.createdAt).toLocaleString(),
    createdAt: log.createdAt,
  };
}

export default function AdminActivityFeed() {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterCategory, setFilterCategory] = useState('all');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    Promise.all([
      listAdminAuditLogs({ limit: 8 }),
      listActivityLogs({ limit: 8 }),
    ])
      .then(([auditData, activityData]) => {
        if (cancelled) return;
        const merged = [...auditData.logs.map(mapAuditLog), ...activityData.logs.map(mapActivityLog)]
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
          .slice(0, 8);
        setActivities(merged);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.response?.data?.message || 'Unable to reach the Zoheaca API cluster.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  const filtered = activities.filter((act) => {
    if (filterCategory === 'all') return true;
    return act.category === PILL_TO_CATEGORY[filterCategory];
  });

  const getCategoryBadge = (tone) => {
    switch (tone) {
      case 'emerald':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'blue':
        return 'bg-blue-50 text-blue-800 border-blue-200';
      case 'purple':
        return 'bg-purple-50 text-purple-800 border-purple-200';
      case 'amber':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'rose':
        return 'bg-rose-50 text-rose-800 border-rose-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs flex flex-col justify-between">

      {/* Header & Filter Pills */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-[#D97706] border border-amber-100 shadow-2xs">
              <Activity className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
                Recent Platform Activity
              </h3>
              <p className="text-[11px] text-slate-500">
                Live immutable audit trail of administrative &amp; operational events
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-xl border border-slate-200/80 shadow-inner">
            {['all', 'onboarding', 'security', 'finance'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCategory(cat)}
                className={`rounded-lg px-2.5 py-1 text-[10px] sm:text-[11px] font-bold capitalize transition-all ${
                  filterCategory === cat
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Activity Feed Timeline List */}
        <div className="mt-3 space-y-2">
          {loading ? (
            <div className="py-8 text-center text-xs text-slate-500">Loading activity&hellip;</div>
          ) : error ? (
            <div className="py-8 text-center text-xs text-rose-600">{error}</div>
          ) : filtered.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">No recent activity in this category.</div>
          ) : (
            filtered.map((item) => (
              <div
                key={item.id}
                className="flex items-start gap-2.5 p-2.5 rounded-xl border border-slate-100 bg-slate-50/40 hover:bg-white hover:border-amber-200 hover:shadow-2xs transition-all"
              >
                {/* Actor Avatar / Icon */}
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white border border-slate-200 text-[#D97706] font-extrabold text-xs shadow-2xs">
                  {item.actor.avatar ? (
                    <img
                      src={item.actor.avatar}
                      alt={item.actor.name}
                      className="h-full w-full rounded-xl object-cover"
                    />
                  ) : (
                    item.actor.name.charAt(0)
                  )}
                </div>

                {/* Action Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1.5 flex-wrap">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-900">
                        {item.actor.name}
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium">
                        ({item.actor.role})
                      </span>
                    </div>

                    <span className="text-[10px] text-slate-400 flex items-center gap-1 font-medium">
                      <Clock className="h-3 w-3" /> {item.timestamp}
                    </span>
                  </div>

                  <p className="mt-0.5 text-xs text-slate-700 leading-snug">
                    <span className="font-semibold text-slate-900">{item.action}: </span>
                    <span className="text-amber-800 font-medium">{item.target}</span>
                  </p>

                  <p className="mt-0.5 text-[11px] text-slate-500 line-clamp-1">
                    {item.details}
                  </p>

                  <div className="mt-1.5 flex items-center gap-1.5">
                    <span
                      className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[9px] font-bold border ${getCategoryBadge(
                        item.badgeTone
                      )}`}
                    >
                      {item.category}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">ID: {item.id}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Footer link to Security Audit Logs */}
      <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
        <span className="text-slate-400 text-[10px] sm:text-[11px]">
          Showing latest platform audit logs (WORM compliant)
        </span>
        <Link
          to="/admin/security"
          className="font-bold text-amber-700 hover:text-amber-800 flex items-center gap-1 text-xs"
        >
          <span>Security Audit Trail</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

    </div>
  );
}
