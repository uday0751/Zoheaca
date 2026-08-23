export function PageHeader({ eyebrow, title, description, actions }) {
  return <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-caption-label uppercase tracking-widest text-primary">{eyebrow}</p><h1 className="mt-2 text-h1-mobile text-on-surface">{title}</h1><p className="mt-1 max-w-2xl text-body-sm text-on-surface-variant">{description}</p></div>{actions && <div className="flex flex-wrap gap-2">{actions}</div>}</div>;
}

export function StatCard({ icon, label, value, detail, tone = 'primary' }) {
  const colors = { primary: 'bg-primary/15 text-primary', warning: 'bg-warning/15 text-warning', danger: 'bg-destructive/10 text-destructive', secondary: 'bg-secondary/15 text-secondary' };
  return <div className="rounded-2xl border border-border bg-surface-container-low p-5"><div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl ${colors[tone]}`}><span className="material-symbols-outlined text-[21px]">{icon}</span></div><p className="text-stat-number text-on-surface">{value ?? '—'}</p><p className="text-body-sm font-semibold text-on-surface">{label}</p>{detail && <p className="mt-1 text-caption-label text-on-surface-variant">{detail}</p>}</div>;
}

export function StatusBadge({ value }) {
  const styles = { active: 'bg-primary/15 text-primary', verified: 'bg-primary/15 text-primary', resolved: 'bg-primary/15 text-primary', restricted: 'bg-warning/15 text-warning', investigating: 'bg-warning/15 text-warning', medium: 'bg-warning/15 text-warning', blocked: 'bg-destructive/10 text-destructive', critical: 'bg-destructive/10 text-destructive', high: 'bg-destructive/10 text-destructive', open: 'bg-secondary/15 text-secondary', low: 'bg-surface-container-highest text-on-surface-variant' };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${styles[value] || 'bg-surface-container-highest text-on-surface-variant'}`}>{value || 'unknown'}</span>;
}

export function Pagination({ page, totalPages, total, onPage }) {
  return <div className="flex items-center justify-between border-t border-border px-4 py-3"><p className="text-caption-label text-on-surface-variant">{total} records</p><div className="flex items-center gap-2"><button disabled={page <= 1} onClick={() => onPage(page - 1)} className="rounded-lg border border-border px-3 py-1.5 text-caption-label font-semibold disabled:opacity-40">Previous</button><span className="text-caption-label text-on-surface-variant">Page {page} of {totalPages}</span><button disabled={page >= totalPages} onClick={() => onPage(page + 1)} className="rounded-lg border border-border px-3 py-1.5 text-caption-label font-semibold disabled:opacity-40">Next</button></div></div>;
}
