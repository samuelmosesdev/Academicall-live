export default function GateCard({ icon: Icon, title, children, action, tone = "text-accent" }) {
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-10rem)] max-w-md items-center justify-center px-4 py-10">
      <div className="w-full rounded-3xl border border-border-light bg-card-light px-6 py-9 text-center shadow-sm">
        {Icon && (
          <span className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-surface-light ${tone}`}>
            <Icon size={24} />
          </span>
        )}
        <h2 className="font-display text-xl font-semibold text-ink">{title}</h2>
        <div className="mt-2 text-sm leading-relaxed text-ink-muted">{children}</div>
        {action}
      </div>
    </div>
  );
}
