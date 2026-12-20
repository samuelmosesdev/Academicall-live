import { Send, X } from "lucide-react";

export default function ReplySheet({
  open, onClose, title, sender, preview, comments, uid, value, onChange, onSubmit, busy, onReactComment,
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-midnight/30 sm:items-center" role="dialog" aria-modal="true">
      <button type="button" aria-label="Close replies" className="absolute inset-0" onClick={onClose} />
      <section className="relative z-10 flex max-h-[82dvh] w-full flex-col rounded-t-3xl border border-border-light bg-card-light shadow-2xl sm:max-h-[70dvh] sm:max-w-lg sm:rounded-3xl">
        <header className="flex items-center gap-3 border-b border-border-light px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink">{title || "Replies"}</p>
            {sender && <p className="truncate text-xs text-ink-muted">{sender}{preview ? ` · ${preview}` : ""}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-surface-light"><X size={18} /></button>
        </header>
        <div className="min-h-32 flex-1 space-y-3 overflow-y-auto px-4 py-4">
          {comments.length === 0 ? <p className="py-8 text-center text-sm text-ink-muted">No replies yet.</p> : comments.map((comment) => (
            <div key={comment.id} className="rounded-2xl bg-surface-light px-3 py-2.5">
              <p className="text-xs font-bold text-ink">{comment.authorName || comment.createdByName || "Student"}</p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-ink-muted">{comment.text || comment.body}</p>
              {onReactComment && (
                <button type="button" onClick={() => onReactComment(comment.id, "like")} className="mt-1 text-xs font-semibold text-accent">👍 React</button>
              )}
            </div>
          ))}
        </div>
        <form onSubmit={(event) => { event.preventDefault(); onSubmit(); }} className="flex items-center gap-2 border-t border-border-light px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <input value={value} onChange={(event) => onChange(event.target.value)} placeholder="Write a reply…" className="h-11 min-w-0 flex-1 rounded-full border border-border-light bg-surface-light px-4 text-sm text-ink outline-none focus:border-accent" />
          <button type="submit" disabled={busy || !value.trim()} aria-label="Send reply" className="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-white disabled:opacity-50"><Send size={17} /></button>
        </form>
      </section>
    </div>
  );
}
