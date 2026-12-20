import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Building2,
  Loader2,
  Clock,
  Lock,
  Users,
  XCircle,
} from "lucide-react";
import { classEventsApi, departmentApi, documentsApi, feedApi, materialSavesApi, usersApi } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { appConfirm, notify } from "../lib/dialogs";
import ScheduleClassModal from "../components/ScheduleClassModal";
import CreateAnnouncementModal from "../components/CreateAnnouncementModal";
import { getAcademicDepartment, getAcademicProgram, getAcademicScope, getCourseRepProgram, matchesAcademicScope } from "../lib/academicScope";
import { useRealtime } from "../lib/realtime";
import { toMillis } from "../components/programme/ProgrammeFeed";
import ProgrammeChat, { CHAT_FRAME } from "../components/programme/chat/ProgrammeChat";
import GateCard from "../components/programme/chat/GateCard";
import { COLLECTION } from "../components/programme/chat/chatHelpers";

function norm(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function levelsMatch(a, b) {
  const normalizedA = norm(a).replace(/\s*level\s*/g, "").trim();
  const normalizedB = norm(b).replace(/\s*level\s*/g, "").trim();
  return normalizedA === normalizedB && normalizedA !== "";
}

function deptsMatch(a, b) {
  return norm(a) === norm(b) && norm(a) !== "";
}

function matchesStudentLevel(itemLevel, studentLevel) {
  if (!studentLevel) return false;
  if (!itemLevel) return true;
  return levelsMatch(itemLevel, studentLevel);
}

export default function StudentDepartment() {
  const navigate = useNavigate();
  const { user, profile, authMode } = useAuth();
  // Hub is scoped by PROGRAM (degree programme), not the broad department.
  // Backend APIs still use a string field named "department" — we pass the program there
  // so class groups, materials, and membership are per-program.
  const program = getAcademicProgram(profile);
  const departmentName = getAcademicDepartment(profile);
  // Scope key used for API filters / membership / course-rep matching
  const department = getAcademicScope(profile);
  const faculty = profile?.faculty || "";
  const level = profile?.level || "";
  const hubTitle = program || "Your programme";
  const hubSubtitleParts = [
    faculty || null,
    departmentName && departmentName !== program ? departmentName : null,
    level || null,
  ].filter(Boolean);

  const [classes, setClasses] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [posts, setPosts] = useState([]);
  const [savedIds, setSavedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState({});
  const [commentBusy, setCommentBusy] = useState({});
  const [classCommentText, setClassCommentText] = useState({});
  const [classCommentBusy, setClassCommentBusy] = useState({});
  const [saveBusy, setSaveBusy] = useState({});
  const [hasCourseRep, setHasCourseRep] = useState(null); // null = loading
  const [showSchedule, setShowSchedule] = useState(false);
  const [showAnnounce, setShowAnnounce] = useState(false);
  const [toast, setToast] = useState("");
  const [feedFilter, setFeedFilter] = useState("all"); // all | updates | classes | materials
  const [membership, setMembership] = useState(null);
  const [membershipLoading, setMembershipLoading] = useState(true);
  const [membershipBusy, setMembershipBusy] = useState(false);
  const [membershipMessage, setMembershipMessage] = useState("");

  useEffect(() => {
    if (authMode !== "api" || !department) {
      setMembershipLoading(false);
      return undefined;
    }
    let alive = true;
    setMembershipLoading(true);
    departmentApi.me(department)
      .then((response) => {
        if (!alive) return;
        setMembership(response.membership || null);
        setMembershipLoading(false);
      })
      .catch(() => {
        if (!alive) return;
        setMembership(null);
        setMembershipLoading(false);
      });
    return () => { alive = false; setMembershipLoading(false); };
  }, [authMode, department]);

  async function requestMembership() {
    setMembershipBusy(true);
    setMembershipMessage("");
    try {
      if (!program) throw new Error("Select an academic program before requesting membership.");
      const response = await departmentApi.join({ program, faculty, level });
      setMembership(response.membership || null);
      setMembershipMessage(response.message || "Request sent.");
    } catch (err) {
      setMembershipMessage(err.message || "Could not send join request.");
    } finally {
      setMembershipBusy(false);
    }
  }

  const myRepDept = getCourseRepProgram(profile);
  const myRepLevel =
    profile?.courseRepMeta?.level || "";

  const isRepHere =
    profile?.role === "courseRep" &&
    deptsMatch(myRepDept, department) &&
    levelsMatch(myRepLevel, level);

  // Is the signed-in user, or anyone else, the Course Rep for this scope?
  useEffect(() => {
    if (authMode !== "api") {
      setHasCourseRep(null);
      return undefined;
    }

    if (
      profile?.role === "courseRep" &&
      deptsMatch(myRepDept, department) &&
      levelsMatch(myRepLevel, level)
    ) {
      setHasCourseRep(true);
      return undefined;
    }

    if (!department || !level) {
      setHasCourseRep(false);
      return undefined;
    }

    let alive = true;
    usersApi
      .courseRepStatus?.(program, level)
      .then((res) => {
        if (alive) setHasCourseRep(Boolean(res?.hasCourseRep));
      })
      .catch(() => {
        if (alive) setHasCourseRep(false);
      });
    return () => { alive = false; };
  }, [department, program, level, authMode, profile?.role, myRepDept, myRepLevel]);

  useEffect(() => {
    if (authMode !== "api") {
      setLoading(false);
      setClasses([]);
      return undefined;
    }

    let alive = true;
    classEventsApi.list()
      .then(({ events = [] }) => alive && setClasses((Array.isArray(events) ? events : []).filter((event) => matchesAcademicScope(event.program || event.department, profile) && matchesStudentLevel(event.level, level))))
      .catch(() => alive && setClasses([]))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [department, program, level, authMode, profile]);

  useEffect(() => {
    if (authMode !== "api") {
      setMaterials([]);
      return undefined;
    }

    let alive = true;
    if (!program || !level) {
      setMaterials([]);
      return undefined;
    }
    documentsApi.list()
      .then(({ documents = [] }) => alive && setMaterials((Array.isArray(documents) ? documents : []).filter((item) => matchesAcademicScope(item.program || item.department, profile) && item.source === "courseRep" && matchesStudentLevel(item.level, level))))
      .catch(() => alive && setMaterials([]));
    return () => { alive = false; };
  }, [department, program, level, authMode, profile]);

  useEffect(() => {
    if (authMode !== "api") {
      setPosts([]);
      return undefined;
    }

    let alive = true;
    if (!program || !level) {
      setPosts([]);
      return undefined;
    }
    feedApi.list("course", `program=${encodeURIComponent(program)}`)
      .then(({ posts = [] }) => alive && setPosts((Array.isArray(posts) ? posts : []).filter((item) => matchesStudentLevel(item.level, level))))
      .catch(() => alive && setPosts([]));
    return () => { alive = false; };
  }, [program, department, level, authMode]);

  useRealtime(["programme.post", "programme.class", "programme.material", "reconnected", "poll"], (_data, eventType) => {
    if (eventType === "programme.class" || eventType === "reconnected" || eventType === "poll") {
      classEventsApi.list()
        .then(({ events = [] }) => setClasses((Array.isArray(events) ? events : []).filter((event) => matchesAcademicScope(event.program || event.department, profile) && matchesStudentLevel(event.level, level))))
        .catch((error) => console.warn("Could not refresh programme classes after live update:", error));
    }
    if (eventType === "programme.post" || eventType === "reconnected" || eventType === "poll") {
      feedApi.list("course", `program=${encodeURIComponent(program)}`)
        .then(({ posts = [] }) => setPosts((Array.isArray(posts) ? posts : []).filter((post) => matchesStudentLevel(post.level, level))))
        .catch((error) => console.warn("Could not refresh programme posts after live update:", error));
    }
    if (eventType === "programme.material" || eventType === "reconnected" || eventType === "poll") {
      documentsApi.list()
        .then(({ documents = [] }) => setMaterials((Array.isArray(documents) ? documents : []).filter((item) => matchesAcademicScope(item.program || item.department, profile) && item.source === "courseRep" && matchesStudentLevel(item.level, level))))
        .catch((error) => console.warn("Could not refresh programme materials after live update:", error));
    }
  });

  useEffect(() => {
    if (!user || authMode !== "api") {
      setSavedIds(new Set());
      return undefined;
    }

    let alive = true;
    materialSavesApi.list()
      .then(({ saves = [] }) => alive && setSavedIds(new Set(saves.map((item) => item.materialId))))
      .catch(() => alive && setSavedIds(new Set()));
    return () => { alive = false; };
  }, [user, authMode]);

  async function saveMaterial(mat) {
    if (!user || authMode !== "api" || savedIds.has(mat.id)) return;
    setSaveBusy((p) => ({ ...p, [mat.id]: true }));
    try {
      await materialSavesApi.create({
        materialId: mat.id,
        title: mat.title || "Untitled",
        url: mat.fileUrl || mat.url || undefined,
        meta: {
          description: mat.description || null,
          fileSize: mat.fileSize || null,
          source: mat.source || null,
          department: mat.department || department,
          faculty: mat.faculty || faculty,
          level: mat.level || level,
          courseCode: mat.course?.code || mat.courseCode || "GENERAL",
          courseTitle: mat.course?.title || mat.courseTitle || "",
          fileName: mat.fileName || mat.title || "material",
          fileUrl: mat.fileUrl || mat.url || null,
        },
      });
      setSavedIds((current) => new Set(current).add(mat.id));
    } catch (e) {
      alert(e.message || "Could not save material.");
    } finally {
      setSaveBusy((p) => ({ ...p, [mat.id]: false }));
    }
  }

  async function addComment(postId) {
    const text = (commentText[postId] || "").trim();
    if (!text || !user || authMode !== "api") return;
    setCommentBusy((p) => ({ ...p, [postId]: true }));
    try {
      const post = posts.find((p) => p.id === postId);
      if (!post) return;
      const { post: updated } = await feedApi.comment("course", postId, text);
      setPosts((current) => current.map((item) => item.id === postId ? updated : item));
      setCommentText((p) => ({ ...p, [postId]: "" }));
    } catch (e) {
      alert(e.message || "Could not post comment.");
    } finally {
      setCommentBusy((p) => ({ ...p, [postId]: false }));
    }
  }

  async function addClassComment(classId) {
    const text = (classCommentText[classId] || "").trim();
    if (!text || !user || authMode !== "api") return;
    setClassCommentBusy((p) => ({ ...p, [classId]: true }));
    try {
      const ev = classes.find((c) => c.id === classId);
      if (!ev) return;
      const { event: updated } = await classEventsApi.comment(classId, text);
      setClasses((current) => current.map((item) => item.id === classId ? updated : item));
      setClassCommentText((p) => ({ ...p, [classId]: "" }));
    } catch (e) {
      alert(e.message || "Could not post comment.");
    } finally {
      setClassCommentBusy((p) => ({ ...p, [classId]: false }));
    }
  }

  /**
   * Toggle a reaction on a post (coursePosts) or class event (classEvents).
   * One reaction per user — clicking the same type removes it; clicking another switches.
   */
  async function togglePostReaction(collectionName, docId, reactionType) {
    if (!user || authMode !== "api") return;
    try {
      const list =
        collectionName === "coursePosts"
          ? posts
          : collectionName === "classEvents"
            ? classes
            : materials;
      const item = list.find((x) => x.id === docId);
      if (!item) return;
      let reactions = Array.isArray(item.reactions) ? [...item.reactions] : [];
      const existing = reactions.findIndex((r) => r.uid === user.uid);
      if (existing >= 0) {
        if (reactions[existing].type === reactionType) {
          reactions.splice(existing, 1); // remove
        } else {
          reactions[existing] = {
            uid: user.uid,
            type: reactionType,
            name: profile?.name || user.email || "Student",
          };
        }
      } else {
        reactions.push({
          uid: user.uid,
          type: reactionType,
          name: profile?.name || user.email || "Student",
        });
      }
      if (collectionName === "classEvents") {
        const { event: updated } = await classEventsApi.react(docId, reactionType);
        setClasses((current) => current.map((entry) => entry.id === docId ? updated : entry));
      } else if (collectionName === "coursePosts") {
        const { post: updated } = await feedApi.react("course", docId, reactionType);
        setPosts((current) => current.map((entry) => entry.id === docId ? updated : entry));
      } else {
        const { document: updated } = await documentsApi.react(docId, reactionType);
        setMaterials((current) => current.map((entry) => entry.id === docId ? updated : entry));
      }
    } catch (e) {
      alert(e.message || "Could not react.");
    }
  }

  /**
   * Toggle a reaction on a comment inside a post or class event.
   */
  async function toggleCommentReaction(
    collectionName,
    docId,
    commentId,
    reactionType
  ) {
    if (!user || authMode !== "api") return;
    try {
      const list =
        collectionName === "coursePosts"
          ? posts
          : collectionName === "classEvents"
            ? classes
            : [];
      const item = list.find((x) => x.id === docId);
      if (!item) return;
      if (!item.comments?.some((comment) => comment.id === commentId)) return;
      if (collectionName === "classEvents") {
        const { event: updated } = await classEventsApi.reactComment(docId, commentId, reactionType);
        setClasses((current) => current.map((entry) => entry.id === docId ? updated : entry));
      } else {
        const { post: updated } = await feedApi.reactComment("course", docId, commentId, reactionType);
        setPosts((current) => current.map((entry) => entry.id === docId ? updated : entry));
      }
    } catch (e) {
      alert(e.message || "Could not react to comment.");
    }
  }

  if (!department) {
    return (
      <GateCard icon={Building2} title="No programme on your profile">
        Complete your profile with faculty, department &amp; programme to see class schedules and course-rep materials.
      </GateCard>
    );
  }

  if (!level) {
    return (
      <GateCard icon={Lock} title="Level not set on your profile">
        Complete your profile with your level so we can show the correct Course Rep group.
      </GateCard>
    );
  }

  const joinButton = (label) => (
    <button type="button" onClick={requestMembership} disabled={membershipBusy} className="mt-5 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-strong disabled:opacity-60">{label}</button>
  );
  const membershipNote = membershipMessage ? <p className="mt-3 text-xs font-medium text-accent-strong">{membershipMessage}</p> : null;

  if (authMode === "api" && membership?.status === "pending") {
    return (
      <GateCard icon={Clock} tone="text-amber-500" title="Waiting for admission">
        A Course Rep will review your request.
        {membershipNote}
      </GateCard>
    );
  }

  if (authMode === "api" && membership?.status === "rejected") {
    return (
      <GateCard icon={XCircle} tone="text-rose-500" title="Membership request rejected" action={<>{joinButton("Request again")}{membershipNote}</>}>
        {membership.reviewReason ? <span className="text-rose-600">Reason: {membership.reviewReason}</span> : "You can ask to join again."}
      </GateCard>
    );
  }

  if (authMode === "api" && membershipLoading) {
    return (
      <div className="mx-auto flex max-w-md items-center justify-center gap-2 rounded-3xl border border-border-light bg-card-light p-8 text-sm text-ink-muted">
        <Loader2 className="animate-spin text-accent" size={18} /> Loading your programme membership…
      </div>
    );
  }

  if (authMode === "api" && !membership && !isRepHere) {
    return (
      <GateCard icon={Users} title="Join your class group" action={<>{joinButton(membershipBusy ? "Sending…" : "Request to join")}{membershipNote}</>}>
        You are not yet a member of this programme group.
      </GateCard>
    );
  }

  if (hasCourseRep === false && !isRepHere && membership?.status !== "active") {
    return (
      <GateCard icon={Lock} title="No Course Rep yet">
        There is no Course Rep assigned for <strong className="text-ink">{hubTitle}</strong>
        {level ? <> · <strong className="text-ink">{level}</strong></> : null}.
        <p className="mt-3 text-xs">Schedules, announcements, and materials stay locked until Admin assigns a Course Rep for your programme and level.</p>
      </GateCard>
    );
  }

  if (hasCourseRep === null || loading) {
    return (
      <div className={CHAT_FRAME} aria-busy="true" aria-label="Loading your class group">
        <div className="flex items-center gap-3 border-b border-border-light bg-card-light px-4 pb-4 pt-[max(1rem,env(safe-area-inset-top))]">
          <span className="h-11 w-11 animate-pulse rounded-full bg-bg-panel-alt" />
          <span className="space-y-2"><span className="block h-3.5 w-40 animate-pulse rounded bg-bg-panel-alt" /><span className="block h-3 w-28 animate-pulse rounded bg-bg-panel-alt" /></span>
        </div>
        <div className="chat-wallpaper flex-1 space-y-4 p-5">
          {[60, 78, 44].map((w, i) => <div key={i} className={`h-20 animate-pulse rounded-2xl bg-card-light ring-1 ring-border-light ${i === 1 ? "ml-auto" : ""}`} style={{ width: `${w}%` }} />)}
        </div>
      </div>
    );
  }

  const now = Date.now();
  const upcoming = classes
    .filter((c) => toMillis(c.startsAt) > now)
    .sort((x, y) => toMillis(x.startsAt) - toMillis(y.startsAt));

  function flash(msg) {
    setToast(msg);
    setTimeout(() => setToast(""), 4000);
  }

  // One conversation, oldest to newest like a chat: updates, upcoming classes and materials.
  // Pinned updates also appear in the bar under the header.
  const feedItems = [
    ...posts.map((p) => ({ kind: "update", id: p.id, at: toMillis(p.createdAt), pinned: Boolean(p.pinned), item: p })),
    ...upcoming.map((c) => ({ kind: "class", id: c.id, at: toMillis(c.createdAt) || toMillis(c.startsAt), pinned: false, item: c })),
    ...materials.map((m) => ({ kind: "material", id: m.id, at: toMillis(m.createdAt), pinned: false, item: m })),
  ].sort((x, y) => x.at - y.at);
  const visibleItems = feedFilter === "all"
    ? feedItems
    : feedItems.filter((f) => ({ updates: "update", classes: "class", materials: "material" }[feedFilter] === f.kind));
  const nextClass = upcoming[0];
  const audience = [program, level].filter(Boolean).join(" · ");

  // A Course Rep can remove their own posts and other Course Reps' posts in the department (the API enforces it).
  async function deletePost(post) {
    if (!(await appConfirm("Delete this post? It disappears for everyone in the department and can't be undone."))) return;
    try {
      await feedApi.remove("course", post.id);
      setPosts((current) => current.filter((item) => item.id !== post.id));
      notify.success("Post deleted");
    } catch (error) {
      notify.error(error?.message || "Couldn't delete the post");
    }
  }

  const canDelete = (row) => row.kind === "update" && profile?.role === "courseRep"
    && (row.item.authorId === user?.uid || (row.item.authorRole || "courseRep") === "courseRep");

  const replies = {
    comments: (m) => (Array.isArray(m.item.comments) ? m.item.comments : []),
    value: (m) => (m.kind === "update" ? commentText[m.id] : classCommentText[m.id]) || "",
    onChange: (m, v) => (m.kind === "update" ? setCommentText((p) => ({ ...p, [m.id]: v })) : setClassCommentText((p) => ({ ...p, [m.id]: v }))),
    onSubmit: (m) => (m.kind === "update" ? addComment(m.id) : addClassComment(m.id)),
    busy: (m) => Boolean(m.kind === "update" ? commentBusy[m.id] : classCommentBusy[m.id]),
    onReactComment: (m, commentId, type) => toggleCommentReaction(COLLECTION[m.kind], m.id, commentId, type),
  };

  return (
    <div className="space-y-3">
      <ProgrammeChat
        title={hubTitle}
        subtitle={hubSubtitleParts.length ? hubSubtitleParts.join(" · ") : "Your programme and level"}
        audience={audience || "your class"}
        filter={feedFilter}
        onFilter={setFeedFilter}
        counts={{ all: 0, updates: posts.length, classes: upcoming.length, materials: materials.length }}
        messages={visibleItems}
        uid={user?.uid}
        isRep={isRepHere}
        profile={profile}
        nextClass={feedFilter === "all" ? nextClass : null}
        onBack={() => navigate("/dashboard")}
        onRepPanel={() => navigate("/dashboard/course-rep")}
        onReact={(row, type) => togglePostReaction(COLLECTION[row.kind], row.id, type)}
        onDelete={(row) => deletePost(row.item)}
        canDelete={canDelete}
        savedIds={savedIds}
        saveBusy={saveBusy}
        onSave={saveMaterial}
        replies={replies}
        composer={{
          isRep: isRepHere,
          onPost: () => setShowAnnounce(true),
          onSchedule: () => setShowSchedule(true),
          onUpload: () => navigate("/dashboard/course-rep#upload"),
        }}
      />

      {toast && (
        <p role="status" className="fixed bottom-24 left-1/2 z-40 -translate-x-1/2 rounded-full bg-midnight px-5 py-2.5 text-sm font-medium text-white shadow-lg animate-quiet-in">
          {toast}
        </p>
      )}

      {/* Quick composers (Course Rep only) */}
      <ScheduleClassModal
        open={showSchedule}
        onClose={(created) => {
          setShowSchedule(false);
          if (created) {
            flash("Class scheduled. Your class can see it now.");
            classEventsApi.list()
              .then(({ events = [] }) => setClasses((Array.isArray(events) ? events : []).filter((event) => matchesAcademicScope(event.program || event.department, profile) && matchesStudentLevel(event.level, level))))
              .catch(() => {});
          }
        }}
        department={departmentName || program}
        program={program}
        level={level}
        faculty={faculty}
        user={user}
        authorName={profile?.name || profile?.nickname || "Course Rep"}
        authMode={authMode}
      />
      <CreateAnnouncementModal
        open={showAnnounce}
        onClose={(created) => {
          setShowAnnounce(false);
          if (created) {
            flash("Announcement posted.");
            feedApi.list("course", `program=${encodeURIComponent(program)}`)
              .then(({ posts = [] }) => {
                setPosts((Array.isArray(posts) ? posts : []).filter((item) => matchesStudentLevel(item.level, level)));
              })
              .catch((error) => {
                console.error("Announcement posted, but the feed refresh failed:", error);
                flash("Announcement posted. Reload to refresh the feed.");
              });
          }
        }}
        department={departmentName || program}
        program={program}
        level={level}
        faculty={faculty}
        user={user}
        authorName={profile?.name || profile?.nickname || "Course Rep"}
        authMode={authMode}
      />
    </div>
  );
}
