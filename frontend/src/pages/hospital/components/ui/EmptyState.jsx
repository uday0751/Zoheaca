import React from 'react';

// Shared empty/loading/error state for Hospital Portal list & detail views.
// Enforces one consistent visual language instead of each page inventing
// its own plain "Loading…" text or ad-hoc empty message.
export default function EmptyState({ icon: Icon, title, description, action, tone = 'neutral' }) {
  const iconTone = {
    neutral: 'bg-slate-100 text-slate-400',
    error: 'bg-rose-50 text-rose-500',
  }[tone];

  return (
    <div className="flex flex-col items-center justify-center gap-2 py-14 px-6 text-center">
      {Icon && (
        <div className={`flex h-11 w-11 items-center justify-center rounded-full mb-1 ${iconTone}`}>
          <Icon className="h-5 w-5" />
        </div>
      )}
      <h4 className="text-sm font-bold text-slate-800">{title}</h4>
      {description && <p className="text-xs text-slate-500 max-w-sm">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
