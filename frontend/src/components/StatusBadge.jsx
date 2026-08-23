const STYLES = {
  pending: 'bg-amber-100 text-amber-700',
  confirmed: 'bg-brand-100 text-brand-700',
  completed: 'bg-slate-200 text-slate-700',
  rejected: 'bg-rose-100 text-rose-700',
  cancelled: 'bg-rose-100 text-rose-700',
};

export default function StatusBadge({ status }) {
  return (
    <span className={`inline-block rounded-full px-3 py-1 text-xs font-medium capitalize ${STYLES[status] || 'bg-slate-100 text-slate-600'}`}>
      {status}
    </span>
  );
}
