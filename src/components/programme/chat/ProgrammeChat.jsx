import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, Calendar, Lock, MessageSquare, Paperclip, Pin, Plus, Send, Settings2, Users } from "lucide-react";
import { safeName, toMillis } from "../ProgrammeFeed";
import { DayDivider } from "./ChatParts";
import ThreadMessage from "./ThreadMessage";
import ReplySheet from "./ReplySheet";
import { ownerId, withDividers } from "./chatHelpers";

// Phones: the chat IS the page (full screen, no inner box). From sm up it is the rounded card it was before.
export const CHAT_FRAME = "fixed inset-0 z-30 flex h-[100dvh] flex-col overflow-hidden bg-surface-light animate-stitch-in sm:static sm:z-auto sm:mx-auto sm:h-[calc(100dvh-8.5rem)] sm:min-h-[30rem] sm:max-w-3xl sm:rounded-3xl sm:border sm:border-border-light sm:shadow-sm";

const FILTERS = [["all", "All"], ["updates", "Updates"], ["classes", "Classes"], ["materials", "Materials"]];

function senderOf(m) {
  const i = m.item;
  if (m.kind === "update") return safeName(i.authorName || i.createdByName);
  if (m.kind === "class") return safeName(i.createdByName);
  return safeName(i.uploadedBy?.name || i.uploadedByName);
}
const photoOf = (m) => m.item.authorPhoto || m.item.uploadedBy?.photoUrl || null;
const roleOf = (m) => (m.kind === "update" ? m.item.authorRole : "courseRep") || "courseRep";

function EmptyThread({ filter, isRep }) {
  const copy = {
    all: ["No messages yet", isRep ? "Post your first announcement, class or material below and your whole class sees it here." : "When your Course Rep posts an update, a class or a material, it appears here like a message."],
    updates: ["No updates yet", "Announcements from your Course Rep will show up here."],
    classes: ["No upcoming classes", "Scheduled classes appear here with the time and venue."],
    materials: ["No materials yet", "Files shared with the class appear here. Save any of them to your Library."],
  }[filter];
  return (
    <div className="mx-auto my-10 max-w-xs rounded-3xl bg-card-light/90 px-6 py-8 text-center shadow-sm ring-1 ring-border-light">
      <span className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-accent-strong"><MessageSquare size={24} /></span>
      <p className="font-display text-base font-semibold text-ink">{copy[0]}</p>
      <p className="mt-1 text-sm text-ink-muted">{copy[1]}</p>
    </div>
  );
}

/**
 * The programme page as a group chat: header with filters, pinned and next-class bars, the thread, and a composer.
 * It only draws; every action is passed in by the page, so behaviour is exactly what the page already did.
 */
export default function ProgrammeChat({
  title, subtitle, audience, filter, onFilter, counts, messages, uid, isRep, profile, nextClass,
  onRepPanel, onBack, onReact, onDelete, canDelete, savedIds, saveBusy, onSave, replies, composer,
}) {
  const scrollRef = useRef(null);
  const stick = useRef(true);
  const seen = useRef({ key: null, count: 0 });
  const [unseen, setUnseen] = useState(0);
  const [openKey, setOpenKey] = useState(null);
  const [flashKey, setFlashKey] = useState(null);

  const rows = useMemo(() => withDividers(messages, senderOf), [messages]);
  const pinned = useMemo(() => [...messages].reverse().find((m) => m.pinned), [messages]);
  const openMessage = openKey ? messages.find((m) => `${m.kind}-${m.id}` === openKey) : null;

  const toBottom = useCallback((smooth = false) => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  }, []);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 140;
    if (stick.current) setUnseen(0);
  };

  // Start at the newest message; follow new ones only if the reader is already at the bottom.
  useLayoutEffect(() => {
    const count = messages.length;
    if (seen.current.key !== filter) {
      seen.current = { key: filter, count };
      stick.current = true;
      toBottom();
      return;
    }
    if (count > seen.current.count) {
      if (stick.current) toBottom(true);
      else setUnseen((n) => n + count - seen.current.count);
    }
    seen.current.count = count;
  }, [messages.length, filter, toBottom]);

  useEffect(() => {
    if (!flashKey) return undefined;
    const t = setTimeout(() => setFlashKey(null), 1800);
    return () => clearTimeout(t);
  }, [flashKey]);

  function jumpTo(m) {
    const key = `${m.kind}-${m.id}`;
    document.getElementById(`msg-${key}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    setFlashKey(key);
  }

  return (
    <div className={CHAT_FRAME}>
      {/* header, like a group chat */}
      <header className="border-b border-border-light bg-card-light">
        <div className="flex items-center gap-2.5 px-3 pb-2 pt-[max(0.625rem,env(safe-area-inset-top))] sm:gap-3 sm:px-4 sm:pb-2.5 sm:pt-3">
          <button type="button" onClick={onBack} aria-label="Back to dashboard" className="-ml-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink transition hover:bg-surface-light sm:hidden"><ArrowLeft size={20} /></button>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-midnight text-lemon dark:bg-lemon dark:text-midnight sm:h-11 sm:w-11"><Users size={19} /></span>
          <div className="min-w-0 flex-1">
            <div role="heading" aria-level="1" className="line-clamp-2 font-display text-base font-semibold leading-tight text-ink sm:truncate sm:text-[1.15rem]">{title}</div>
            <p className="mt-0.5 truncate text-[0.7rem] text-ink-muted sm:text-xs">{subtitle}</p>
          </div>
          {isRep && (
            <button type="button" onClick={onRepPanel} aria-label="Rep panel" className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-border-light px-2.5 text-xs font-semibold text-ink-muted transition hover:border-border-strong hover:text-ink sm:px-3">
              <Settings2 size={15} /> <span className="hidden sm:inline">Rep panel</span>
            </button>
          )}
        </div>
        <div className="flex gap-1.5 overflow-x-auto px-3 pb-2 sm:px-4 sm:pb-2.5 [scrollbar-width:none]" role="tablist" aria-label="Show">
          {FILTERS.map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={filter === id} onClick={() => onFilter(id)}
              className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition ${filter === id ? "bg-midnight text-white dark:bg-lemon dark:text-midnight" : "bg-surface-light text-ink-muted hover:text-ink"}`}>
              {label}{counts[id] > 0 && <span className={`num rounded-full px-1.5 text-[0.65rem] ${filter === id ? "bg-white/20" : "bg-card-light"}`}>{counts[id]}</span>}
            </button>
          ))}
        </div>
        {(pinned || nextClass) && (
          <div className="flex flex-col divide-y divide-border-light border-t border-border-light">
            {pinned && (
              <button type="button" onClick={() => jumpTo(pinned)} className="flex items-center gap-2.5 px-3 py-2 text-left transition hover:bg-surface-light sm:px-4">
                <Pin size={14} className="shrink-0 text-lemon-deep" strokeWidth={2.4} />
                <span className="min-w-0 flex-1 truncate text-xs text-ink-muted"><b className="text-ink">Pinned · </b>{pinned.item.title || pinned.item.body}</span>
              </button>
            )}
            {nextClass && (
              <button type="button" onClick={() => onFilter("classes")} className={`items-center gap-2.5 px-3 py-2 text-left transition hover:bg-surface-light sm:px-4 ${pinned ? "hidden sm:flex" : "flex"}`}>
                <Calendar size={14} className="shrink-0 text-aqua-deep dark:text-aqua" />
                <span className="min-w-0 flex-1 truncate text-xs text-ink-muted">
                  <b className="text-ink">Next class · </b>{nextClass.courseCode ? `${nextClass.courseCode} · ` : ""}{nextClass.title}
                </span>
                <span className="shrink-0 text-xs font-semibold text-ink">
                  {new Date(toMillis(nextClass.startsAt)).toLocaleDateString([], { weekday: "short" })} {new Date(toMillis(nextClass.startsAt)).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                </span>
              </button>
            )}
          </div>
        )}
      </header>

      {/* the thread */}
      <div className="relative min-h-0 flex-1">
        <div ref={scrollRef} onScroll={onScroll} className="chat-wallpaper h-full space-y-1.5 overflow-y-auto overscroll-contain px-2.5 pb-4 pt-2 sm:px-5" aria-label={`Messages for ${audience}`} aria-live="polite">
          {rows.length === 0 ? <EmptyThread filter={filter} isRep={isRep} /> : rows.map((row) => {
            if (row.divider) return <DayDivider key={row.key} label={row.label} />;
            const sender = senderOf(row);
            const mine = !!uid && ownerId(row.item) === uid;
            const key = `${row.kind}-${row.id}`;
            return (
              <div key={row.key} className={row.lastOfRun ? "pb-2" : ""}>
                <ThreadMessage
                  m={row} sender={sender} photo={photoOf(row)} role={roleOf(row)} mine={mine} uid={uid} showAvatar={row.lastOfRun}
                  flash={flashKey === key}
                  onReact={(type) => onReact(row, type)}
                  onOpenReplies={() => setOpenKey(key)}
                  onDelete={canDelete(row) ? () => onDelete(row) : undefined}
                  saved={savedIds.has(row.id)} saving={!!saveBusy[row.id]} onSave={row.kind === "material" ? () => onSave(row.item) : undefined}
                />
              </div>
            );
          })}
        </div>
        {unseen > 0 && (
          <button type="button" onClick={() => { toBottom(true); setUnseen(0); }}
            className="absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white shadow-lg animate-quiet-in">
            <ArrowDown size={14} /> {unseen} new {unseen === 1 ? "message" : "messages"}
          </button>
        )}
      </div>

      {/* composer */}
      {composer.isRep ? (
        <ComposerBar profile={profile} audience={audience} {...composer} />
      ) : (
        <div className="flex items-center gap-2.5 border-t border-border-light bg-card-light px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-xs text-ink-muted">
          <Lock size={14} className="shrink-0" />
          <span>Only your Course Rep can post here.<span className="hidden sm:inline"> React to any message, or tap <b className="text-ink">Reply</b> to join the conversation.</span></span>
        </div>
      )}

      <ReplySheet
        open={!!openMessage}
        onClose={() => setOpenKey(null)}
        title={openMessage?.item.title}
        sender={openMessage ? senderOf(openMessage) : ""}
        preview={openMessage ? openMessage.item.body || openMessage.item.venue || "" : ""}
        comments={openMessage ? replies.comments(openMessage) : []}
        uid={uid}
        value={openMessage ? replies.value(openMessage) : ""}
        onChange={(v) => replies.onChange(openMessage, v)}
        onSubmit={() => replies.onSubmit(openMessage)}
        busy={openMessage ? replies.busy(openMessage) : false}
        onReactComment={(commentId, type) => replies.onReactComment(openMessage, commentId, type)}
      />
    </div>
  );
}

function ComposerBar({ profile, audience, onPost, onSchedule, onUpload }) {
  const [menu, setMenu] = useState(false);
  const first = String(profile?.nickname || profile?.name || "").split(" ")[0];
  return (
    <div className="relative border-t border-border-light bg-card-light px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
      {menu && (
        <>
          <button type="button" aria-label="Close menu" className="fixed inset-0 z-10 cursor-default" onClick={() => setMenu(false)} />
          <div className="absolute bottom-full left-3 z-20 mb-2 w-56 overflow-hidden rounded-2xl border border-border-light bg-card-light shadow-xl animate-quiet-in">
            {[[Calendar, "Schedule a class", onSchedule], [Paperclip, "Share a material", onUpload]].map(([Icon, label, action]) => (
              <button key={label} type="button" onClick={() => { setMenu(false); action(); }} className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-ink transition hover:bg-surface-light">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-soft text-accent-strong"><Icon size={15} /></span>{label}
              </button>
            ))}
          </div>
        </>
      )}
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => setMenu((v) => !v)} aria-label="More: schedule a class or share a material" aria-expanded={menu}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface-light text-ink transition hover:bg-bg-hover"><Plus size={20} /></button>
        <button type="button" onClick={onPost} className="h-11 min-w-0 flex-1 truncate rounded-full border border-border-light bg-surface-light px-4 text-left text-sm text-ink-muted transition hover:border-border-strong">
          Write to {audience || "your class"}{first ? `, ${first}` : ""}…
        </button>
        <button type="button" onClick={onPost} aria-label="Post an announcement" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-white shadow-sm transition hover:bg-accent-strong"><Send size={17} /></button>
      </div>
    </div>
  );
}
