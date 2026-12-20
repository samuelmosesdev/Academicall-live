export function DayDivider({ label }) {
  return (
    <div className="flex items-center gap-3 py-2">
      <span className="h-px flex-1 bg-border-light" />
      <span className="rounded-full border border-border-light bg-card-light px-3 py-1 text-[0.65rem] font-semibold text-ink-muted shadow-sm">{label}</span>
      <span className="h-px flex-1 bg-border-light" />
    </div>
  );
}
