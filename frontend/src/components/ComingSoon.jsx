export default function ComingSoon({ title = 'Coming soon', description, icon = 'hourglass_top' }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 py-24 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
        <span className="material-symbols-outlined text-[32px]">{icon}</span>
      </div>
      <h1 className="text-h3 text-on-surface">{title}</h1>
      <p className="max-w-md text-body-sm text-on-surface-variant">
        {description || "We're still building this. Check back soon."}
      </p>
    </div>
  );
}
