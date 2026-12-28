import { Link } from "react-router-dom";
import { documentReaderPath, readableDocument } from "../../../lib/documentReader";
import { Bookmark, Calendar, Clock, MapPin, MessageCircle, Paperclip, Trash2 } from "lucide-react";
import { toMillis } from "../ProgrammeFeed";

const REACTION_TYPES = {
  like: "👍",
  haha: "😂",
  love: "❤️",
};

function Avatar({ sender, photo, role }) {
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border-light bg-accent-soft text-xs font-bold text-accent-strong" title={`${sender} · ${role}`}>
      {photo ? <img src={photo} alt="" className="h-full w-full object-cover" /> : sender.slice(0, 1).toUpperCase()}
    </span>
  );
}

function Reactions({ reactions = [], uid, onReact }) {
  const normalized = Array.isArray(reactions) ? reactions : [];
  const mine = normalized.find((reaction) => reaction?.uid === uid);
  const summary = Object.entries(REACTION_TYPES)
    .map(([type, emoji]) => [emoji, normalized.filter((reaction) => reaction?.type === type).length])
    .filter(([, count]) => count > 0);
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5">
      {summary.length > 0 && (
        <span className="inline-flex items-center gap-1 rounded-full border border-border-light bg-card-light px-2 py-1 text-xs">
          {summary.map(([emoji, count]) => <span key={emoji}>{emoji} {count}</span>)}
        </span>
      )}
      <button type="button" onClick={() => onReact(mine?.type || "like")} className={`rounded-full px-2.5 py-1 text-xs font-semibold transition ${mine ? "bg-accent-soft text-accent-strong" : "text-ink-muted hover:bg-surface-light"}`}>
        {mine ? `${REACTION_TYPES[mine.type]} Reacted` : "React"}
      </button>
    </div>
  );
}

export default function ThreadMessage({
  m, sender, photo, role, mine, uid, showAvatar, flash, onReact, onOpenReplies, onDelete, saved, saving, onSave,
}) {
  const item = m.item;
  const readerPath = m.kind === "material" ? documentReaderPath(item) : null;
  const at = toMillis(m.at);
  const comments = Array.isArray(item.comments) ? item.comments : [];
  const typeLabel = m.kind === "update" ? "ANNOUNCEMENT" : m.kind === "class" ? "CLASS" : "MATERIAL";

  return (
    <article id={`msg-${m.kind}-${m.id}`} className={`flex items-end gap-2 ${flash ? "animate-quiet-in" : ""}`}>
      <div className="w-8 shrink-0">{showAvatar && <Avatar sender={sender} photo={photo} role={role} />}</div>
      <div className={`min-w-0 max-w-[86%] rounded-2xl border border-border-light bg-card-light shadow-sm sm:max-w-[72%] ${mine ? "rounded-br-md" : "rounded-bl-md"}`}>
        <div className="px-3.5 py-3 sm:px-4">
          {showAvatar && (
            <div className="mb-1.5 flex items-center gap-2">
              <span className="truncate text-xs font-bold text-ink">{sender}</span>
              {role && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[0.58rem] font-bold uppercase tracking-wide text-accent-strong">{role}</span>}
            </div>
          )}

          {m.kind === "update" && (
            <>
              {item.title && <p className="font-display text-[0.95rem] font-semibold text-ink">{item.title}</p>}
              {item.body && <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-ink-muted">{item.body}</p>}
            </>
          )}

          {m.kind === "class" && (
            <>
              <div className="mb-2 flex items-center gap-2 text-[0.62rem] font-bold tracking-[0.12em] text-accent-strong"><Calendar size={13} /> {typeLabel}</div>
              <p className="font-display text-[0.95rem] font-semibold text-ink">{item.courseCode ? `${item.courseCode} · ` : ""}{item.title}</p>
              <div className="mt-2 space-y-1 text-xs text-ink-muted">
                <p className="flex items-center gap-1.5"><Clock size={13} /> {at ? new Date(at).toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "Time not set"}</p>
                {item.venue && <p className="flex items-center gap-1.5"><MapPin size={13} /> {item.venue}</p>}
              </div>
            </>
          )}

          {m.kind === "material" && (
            <>
              <div className="mb-2 flex items-center gap-2 text-[0.62rem] font-bold tracking-[0.12em] text-accent-strong"><Paperclip size={13} /> {typeLabel}</div>
              <p className="font-display text-[0.95rem] font-semibold text-ink">{item.title || "Study material"}</p>
              {item.description && <p className="mt-1 text-sm text-ink-muted">{item.description}</p>}
              {readerPath ? (
                <Link to={readerPath} className="mt-3 inline-flex h-9 items-center rounded-full bg-accent px-3 text-xs font-semibold text-white">Open document</Link>
              ) : <p role="status" className="mt-3 text-xs text-ink-muted">{readableDocument(item).error}</p>}
            </>
          )}

          <div className="mt-2 flex items-end justify-between gap-2">
            <Reactions reactions={item.reactions} uid={uid} onReact={onReact} />
            <time className="pb-1 text-[0.62rem] text-ink-muted">{at ? new Date(at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : ""}</time>
          </div>

          <div className="mt-2 flex items-center gap-1 border-t border-border-light pt-2">
            <button type="button" onClick={onOpenReplies} className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-semibold text-ink-muted hover:bg-surface-light">
              <MessageCircle size={13} /> {comments.length ? `${comments.length} ${comments.length === 1 ? "reply" : "replies"}` : "Reply"}
            </button>
            {m.kind === "material" && onSave && (
              <button type="button" onClick={onSave} disabled={saved || saving} className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-semibold text-ink-muted hover:bg-surface-light disabled:opacity-60">
                <Bookmark size={13} fill={saved ? "currentColor" : "none"} /> {saved ? "Saved" : saving ? "Saving…" : "Save"}
              </button>
            )}
            {onDelete && (
              <button type="button" onClick={onDelete} aria-label="Delete" className="ml-auto inline-flex h-7 w-7 items-center justify-center rounded-full text-ink-muted hover:bg-rose-50 hover:text-rose-600"><Trash2 size={13} /></button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
