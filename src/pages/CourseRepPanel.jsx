import "../course-rep.css";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";
import {
  CalendarPlus,
  Send,
  Loader2,
  Trash2,
  Bell,
  Users,
  BookOpen,
  Inbox,
  FileScan,
  Upload,
  CheckCircle2,
} from "lucide-react";
import { db } from "../firebase/config";
import { useAuth } from "../context/AuthContext";
import { isCourseRep, isAdmin, isManager } from "../lib/roles";
import { logActivity } from "../lib/activityLog";
import { uploadDocumentToCloudinary } from "../lib/cloudinaryUpload";
import AiCourseImportModal from "../components/AiCourseImportModal";
import ScheduleClassModal from "../components/ScheduleClassModal";
import CreateAnnouncementModal from "../components/CreateAnnouncementModal";
import { displayLabel } from "../components/UserAvatar";
import { classEventsApi, departmentApi, requestsApi, coursesApi, documentsApi } from "../lib/api";
import { appAlert, appConfirm, appPrompt } from "../lib/dialogs";

const field =
  "w-full rounded-xl border border-border-light bg-card-light px-3 py-2 text-sm text-ink focus:border-teal focus:outline-none";

const LEVELS = [
  "100 Level",
  "200 Level",
  "300 Level",
  "400 Level",
  "500 Level",
  "Postgraduate",
  "General",
];

export default function CourseRepPanel() {
  const { user, profile, authMode } = useAuth();
  const allowed =
    isCourseRep(profile) || isAdmin(profile) || isManager(profile);

  // The API's historical "department" scope field contains the assigned programme.
  const department = profile?.courseRepMeta?.program || profile?.program || "";
  const level =
    profile?.courseRepMeta?.level ||
    profile?.courseRepLevel ||
    profile?.level ||
    "";
  const faculty =
    profile?.courseRepMeta?.faculty || profile?.faculty || "";

  // Schedule class
  const [title, setTitle] = useState("");
  const [courseCode, setCourseCode] = useState("");
  const [venue, setVenue] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  // Request course
  const [cCode, setCCode] = useState("");
  const [cTitle, setCTitle] = useState("");
  const [cLevel, setCLevel] = useState("100 Level");
  const [cDesc, setCDesc] = useState("");
  const [cBusy, setCBusy] = useState(false);

  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [myClasses, setMyClasses] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [deptCourses, setDeptCourses] = useState([]);
  const [studentCount, setStudentCount] = useState(null);
  const [members, setMembers] = useState([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [memberTab, setMemberTab] = useState("pending");
  const [withdrawReason, setWithdrawReason] = useState({});

  // Material upload state
  const [matCourseId, setMatCourseId] = useState("");
  const [matScope, setMatScope] = useState("course");
  const [matTitle, setMatTitle] = useState("");
  const [matFile, setMatFile] = useState(null);
  const [matBusy, setMatBusy] = useState(false);
  const [matProgress, setMatProgress] = useState(0);
  const [repMaterials, setRepMaterials] = useState([]);
  const [panelSection, setPanelSection] = useState("materials");
  const [materialsLoading, setMaterialsLoading] = useState(true);
  const [materialsError, setMaterialsError] = useState("");
  const [materialsAttempt, setMaterialsAttempt] = useState(0);
  const [membersError, setMembersError] = useState("");
  const materialTitleRef = useRef(null);

  // AI import
  const [showAiImport, setShowAiImport] = useState(false);

  // Centered mobile composers (viewport modal, not page scroll position)
  const [showSchedule, setShowSchedule] = useState(false);
  const [showAnnounce, setShowAnnounce] = useState(false);

  const loadMembers = useCallback(async () => {
    if (authMode !== "api" || !department) return;
    setMembersLoading(true);
    setMembersError("");
    try {
      const response = await departmentApi.members({ department, status: memberTab });
      setMembers(response.members || []);
    } catch (error) {
      setMembersError(error.message || "Could not load programme members.");
      setMembers([]);
    } finally {
      setMembersLoading(false);
    }
  }, [authMode, department, memberTab]);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  async function handleMemberAction(action, id) {
    try {
      if (action === "admit") await departmentApi.admit(id);
      if (action === "reject") {
        const reason = (await appPrompt("Why are you rejecting this admission?", { required: true }))?.trim();
        if (!reason) return;
        await departmentApi.reject(id, reason);
      }
      if (action === "withdraw") {
        const reason = withdrawReason[id]?.trim();
        if (!reason) return appAlert("Please enter a reason for withdrawal");
        await departmentApi.requestWithdraw(id, reason);
        setWithdrawReason((previous) => ({ ...previous, [id]: "" }));
      }
      await loadMembers();
    } catch (error) {
      appAlert(error.message || "Could not update member");
    }
  }

  // Classes created by this rep
  useEffect(() => {
    if (authMode === "api") {
      let alive = true;
      classEventsApi.list().then(({ events = [] }) => {
        if (alive) setMyClasses(events.filter((event) => event.createdBy === user?.uid));
      }).catch(() => alive && setMyClasses([]));
      return () => { alive = false; };
    }
    if (!user?.uid) return;
    const q = query(
      collection(db, "classEvents"),
      where("createdBy", "==", user.uid)
    );
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => {
          const ta = a.startsAt?.toDate?.() || a.startsAt || 0;
          const tb = b.startsAt?.toDate?.() || b.startsAt || 0;
          return new Date(tb) - new Date(ta);
        });
        setMyClasses(list);
      },
      () => setMyClasses([])
    );
  }, [user?.uid, authMode]);

  // My requests (course / material)
  useEffect(() => {
    if (authMode === "api") {
      let alive = true;
      requestsApi.list().then(({ requests = [] }) => {
        if (alive) setMyRequests(requests.filter((request) => request.requesterUid === user?.uid));
      }).catch(() => alive && setMyRequests([]));
      return () => { alive = false; };
    }
    if (!user?.uid) return;
    const unsub = onSnapshot(
      collection(db, "requests"),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((r) => r.requesterUid === user.uid);
        list.sort(
          (a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)
        );
        setMyRequests(list);
      },
      () => setMyRequests([])
    );
    return unsub;
  }, [user?.uid, authMode]);

  // Courses already for this programme
  useEffect(() => {
    if (authMode === "api") {
      if (!department) {
        setDeptCourses([]);
        return undefined;
      }
      let alive = true;
      coursesApi.list().then(({ courses = [] }) => {
        if (!alive) return;
        setDeptCourses(courses
          .filter((course) => course.department === department && (!level || !course.level || course.level === level))
          .sort((a, b) => String(a.code || "").localeCompare(String(b.code || ""))));
      }).catch(() => alive && setDeptCourses([]));
      return () => { alive = false; };
    }
    if (!department) {
      setDeptCourses([]);
      return;
    }
    return onSnapshot(
      collection(db, "courses"),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter(
            (c) =>
              c.department === department &&
              c.published !== false &&
              (!level || !c.level || c.level === level)
          )
          .sort((a, b) =>
            String(a.code || "").localeCompare(String(b.code || ""))
          );
        setDeptCourses(list);
      },
      () => setDeptCourses([])
    );
  }, [department, level, authMode]);

  useEffect(() => {
    if (authMode !== "api" || !user?.uid) return undefined;
    let alive = true;
    setMaterialsLoading(true);
    setMaterialsError("");
    documentsApi.list().then(({ documents = [] }) => {
      if (alive) setRepMaterials(documents.filter((document) => document.uploadedById === user.uid && document.source === "courseRep"));
    }).catch((error) => { if (alive) setMaterialsError(error.message || "Could not load published materials."); })
      .finally(() => { if (alive) setMaterialsLoading(false); });
    return () => { alive = false; };
  }, [authMode, user?.uid, materialsAttempt]);

  async function requestMaterialDelete(document) {
    const reason = (await appPrompt(`Why should "${document.title}" be removed?`, { required: true }))?.trim();
    if (!reason) return;
    try {
      await documentsApi.requestDelete(document.id, reason);
      setMsg("Delete request sent to staff for approval.");
    } catch (error) {
      setErr(error.message || "Could not request material deletion.");
    }
  }

  // Students in same department AND level only
  useEffect(() => {
    if (authMode === "api") {
      setStudentCount(null);
      return;
    }
    if (!department || !level) {
      setStudentCount(0);
      return;
    }
    (async () => {
      try {
        const snap = await getDocs(
          query(collection(db, "users"), where("department", "==", department))
        );
        const n = snap.docs.filter((d) => {
          const u = d.data();
          const r = u.role || "user";
          if (r !== "user" && r !== "courseRep") return false;
          return String(u.level || "").trim() === String(level).trim();
        }).length;
        setStudentCount(n);
      } catch {
        setStudentCount(null);
      }
    })();
  }, [department, level, authMode]);

  // NOTE: Fan-out of notifications and per-student timetable events
  // is handled server-side by a Cloud Function listening to `classEvents`.

  async function scheduleClass(e) {
    e.preventDefault();
    setMsg("");
    setErr("");
    if (!department || !level) {
      return setErr(
        "No department/level on your Course Rep profile. Ask Admin to assign you with a department AND level."
      );
    }
    if (!title.trim() || !startsAt) {
      return setErr("Title and start time are required.");
    }

    setBusy(true);
    try {
      const start = new Date(startsAt);
      const end = endsAt ? new Date(endsAt) : null;

      const { event } = authMode === "api"
        ? await classEventsApi.create({
            title: title.trim(), courseCode: courseCode.trim().toUpperCase() || null,
            venue: venue.trim() || null, notes: notes.trim() || null,
            startsAt: start.toISOString(), endsAt: end ? end.toISOString() : null,
            faculty: faculty || null, department, level: level || null,
            createdByName: profile?.name || user.email,
          })
        : { event: await addDoc(collection(db, "classEvents"), {
        title: title.trim(),
        courseCode: courseCode.trim().toUpperCase() || null,
        venue: venue.trim() || null,
        notes: notes.trim() || null,
        startsAt: start,
        endsAt: end,
        faculty: faculty || null,
        department,
        level: level || null,
        createdBy: user.uid,
        createdByName: profile?.name || user.email,
        createdAt: serverTimestamp(),
      }) };
      await logActivity({
        actorUid: user.uid,
        actorName: profile?.name || user.email,
        action: "class.schedule",
        targetUid: null,
        targetName: null,
        reference: event.id,
        meta: { title: title.trim() },
      });

      setTitle("");
      setCourseCode("");
      setVenue("");
      setStartsAt("");
      setEndsAt("");
      setNotes("");
      setMsg(
        `Class scheduled for ${department}${level ? ` · ${level}` : ""}.`
      );
    } catch (error) {
      setErr(error.message || "Failed to schedule. Check Firestore rules.");
    } finally {
      setBusy(false);
    }
  }

  async function cancelClass(ev) {
    const ok = await appConfirm(
      `Cancel "${ev.title}"? Students in ${department} · ${level || "your level"} will be notified.`
    );
    if (!ok) return;
    try {
      if (authMode === "api") await classEventsApi.remove(ev.id);
      else await deleteDoc(doc(db, "classEvents", ev.id));
      await logActivity({
        actorUid: user.uid,
        actorName: profile?.name || user.email,
        action: "class.cancel",
        reference: department,
        meta: { title: ev.title },
      });
      await logActivity({
        actorUid: user.uid,
        actorName: profile?.name || user.email,
        action: "class.cancel",
        reference: department,
        meta: { title: ev.title },
      });
      setMsg(`Cancelled "${ev.title}" and notified the department.`);
    } catch (error) {
      setErr(error.message || "Could not cancel.");
    }
  }

  async function requestAddCourse(e) {
    e.preventDefault();
    setMsg("");
    setErr("");
    if (!department) {
      return setErr("No department on your Course Rep profile.");
    }
    if (!cCode.trim() || !cTitle.trim()) {
      return setErr("Course code and title are required.");
    }
    setCBusy(true);
    try {
      await requestsApi.create({
        type: "course",
        status: "pending",
        title: `Add course ${cCode.trim().toUpperCase()} — ${cTitle.trim()}`,
        details: cDesc.trim() || null,
        requesterUid: user.uid,
        requesterName: profile?.name || user.email,
        requesterEmail: user.email,
        requesterRole: "courseRep",
        payload: {
          courseDraft: {
            code: cCode.trim().toUpperCase(),
            title: cTitle.trim(),
            description: cDesc.trim() || null,
            level: cLevel || level,
            faculty: faculty || null,
            department,
            published: false,
          },
        },
      });
      setCCode("");
      setCTitle("");
      setCDesc("");
      setMsg(
        "Course request sent. It will appear under Admin → Requests → Course Reps."
      );
    } catch (error) {
      setErr(error.message || "Request failed — check Firestore rules for requests.");
    } finally {
      setCBusy(false);
    }
  }

  async function uploadMaterial(e) {
    e.preventDefault();
    setErr("");
    setMsg("");

    if (!matTitle.trim() || !matFile) {
      return setErr("Title and file are required.");
    }

    const course = matScope === "course"
      ? deptCourses.find((item) => item.id === matCourseId)
      : null;

    if (matScope === "course" && !course) {
      return setErr("Select an assigned programme course.");
    }

    setMatBusy(true);
    try {
      const res = await uploadDocumentToCloudinary(matFile, (p) => setMatProgress(p));
      const url = res.secure_url || res.url;
      const bytes = res.bytes || matFile.size;

      const { document: published } = await documentsApi.create({
        title: matTitle.trim(),
        fileUrl: url,
        fileSize: bytes || matFile.size,
        fileName: matFile.name,
        courseId: course?.id || null,
        courseCode: course?.code || null,
        courseTitle: course?.title || null,
        faculty: course?.faculty || faculty || null,
        department: department || null,
        program: department || null,
        programId: profile?.courseRepMeta?.programId || profile?.programId || null,
        level: course?.level || level || null,
        source: "courseRep",
        status: "approved",
      });

      if (published) setRepMaterials((items) => [{ ...published, course }, ...items.filter((item) => item.id !== published.id)]);
      setMatTitle("");
      setMatFile(null);
      setMatScope("course");
      setMatCourseId("");
      setMsg(
        matScope === "course"
          ? "Material published to the selected course."
          : "Material published to the programme group."
      );
    } catch (ex) {
      setErr(ex.message || "Upload failed");
    } finally {
      setMatBusy(false);
      setMatProgress(0);
    }
  }

  if (!allowed) {
    return (
      <div className="rounded-2xl border border-border-light bg-card-light p-6 text-sm text-ink-muted">
        You are not assigned as a Course Rep. Ask an Admin to assign you under{" "}
        <strong>Users → Make Course Rep</strong> with your programme.
      </div>
    );
  }

  return (
    <div className="rep-workspace" data-rep-ui="workspace-v1">
      <header className="rep-heading">
        <div><p className="rep-eyebrow">Programme workspace</p><h1>Course Rep panel</h1>
          <p className="rep-assignment">{department || "Programme not assigned"} <span>·</span> {level || "Level not assigned"}</p>
          {faculty && <p className="rep-faculty">{faculty}</p>}
        </div>
        <span className="rep-publish-note"><CheckCircle2 size={15} /> Posts & materials publish immediately</span>
      </header>
      <div className="rep-actions" aria-label="Quick actions">
        <button type="button" aria-label="Write update" className="rep-action rep-action-primary" onClick={() => setShowAnnounce(true)}><Send size={19} /><span><strong>Write update</strong><small>Reach your programme</small></span></button>
        <button type="button" aria-label="Upload material" className="rep-action" onClick={() => { setPanelSection("materials"); requestAnimationFrame(() => materialTitleRef.current?.focus()); }}><Upload size={19} /><span><strong>Upload material</strong><small>Publish notes and resources</small></span></button>
        <button type="button" aria-label="Schedule class" className="rep-action" onClick={() => setShowSchedule(true)}><CalendarPlus size={19} /><span><strong>Schedule class</strong><small>Keep your level up to date</small></span></button>
      </div>
      <div className="flex flex-wrap gap-3 items-center">
        <div className="inline-flex items-center gap-2 rounded-xl border border-border-light bg-card-light px-4 py-2 text-sm text-ink">
          <Users size={16} className="text-teal" />
          {studentCount == null
            ? "Manage members in People"
            : `${studentCount} student(s) in this programme`}
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-border-light bg-card-light px-4 py-2 text-sm text-ink">
          <BookOpen size={16} className="text-teal" />
          {deptCourses.length} course(s) · {level || "no level set"}
        </div>
        <div className="ml-auto">
          <button
            type="button"
            onClick={() => setShowAiImport(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-teal/40 bg-teal-soft px-3 py-2 text-sm font-semibold text-teal"
          >
            <FileScan size={15} /> AI import courses
          </button>
        </div>
      </div>

      {msg && (
        <p role="status" className="rounded-xl bg-teal-soft px-4 py-2 text-sm text-teal">{msg}</p>
      )}
      {err && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-600">{err}</p>
      )}

      <nav className="rep-section-nav" aria-label="Course Rep sections">
        {[["materials", "Materials"], ["members", "People"], ["courses", "Courses"], ["schedule", "Schedule"], ["requests", "Requests"]].map(([id, label]) => (
          <button key={id} id={`rep-nav-${id}`} type="button" aria-pressed={panelSection === id} aria-controls={`rep-section-${id}`} onClick={() => setPanelSection(id)}>{label}</button>
        ))}
      </nav>
      <div id="rep-section-members" className="rep-group" role="region" aria-labelledby="rep-nav-members" hidden={panelSection !== "members"}>
      {authMode === "api" && (
        <section className="space-y-4 rounded-2xl border border-border-light bg-card-light p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-ink">Programme members</h2>
            <div className="flex gap-2 text-xs font-semibold">
              {[["pending", "Pending"], ["active", "Active"]].map(([id, label]) => (
                <button key={id} type="button" onClick={() => setMemberTab(id)} className={`rounded-lg px-3 py-1.5 ${memberTab === id ? "bg-teal-soft text-teal" : "bg-surface-light text-ink-muted"}`}>{label}</button>
              ))}
            </div>
          </div>
          {membersError && <p role="alert" className="rep-list-state">{membersError} <button type="button" onClick={loadMembers} className="underline">Retry members</button></p>}
          {membersError ? null : membersLoading ? <p className="text-sm text-ink-muted">Loading…</p> : members.length === 0 ? <p className="text-sm text-ink-muted">No {memberTab} members.</p> : <ul className="space-y-3">{members.map((member) => <li key={member.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-light bg-surface-light p-3"><div><p className="text-sm font-semibold text-ink">{member.user?.name || member.user?.email}</p><p className="text-xs text-ink-muted">Program: {member.user?.program || "Not set"} · ID: {member.user?.uniqueId || "Not set"} · Level: {member.user?.level || member.level || "Not set"}</p></div>{memberTab === "pending" ? <div className="flex gap-2"><button type="button" onClick={() => handleMemberAction("admit", member.id)} className="rounded-lg bg-aqua-deep px-3 py-1.5 text-xs font-bold text-white">Admit</button><button type="button" onClick={() => handleMemberAction("reject", member.id)} className="rounded-lg bg-rose-100 px-3 py-1.5 text-xs font-bold text-rose-700">Reject</button></div> : <div className="flex flex-col gap-2 sm:flex-row"><input value={withdrawReason[member.id] || ""} onChange={(event) => setWithdrawReason((previous) => ({ ...previous, [member.id]: event.target.value }))} placeholder="Withdrawal reason…" className="rounded-lg border border-border-light bg-card-light px-3 py-1.5 text-xs" /><button type="button" onClick={() => handleMemberAction("withdraw", member.id)} className="rounded-lg bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-800">Request withdrawal</button></div>}</li>)}</ul>}
        </section>
      )}

      </div>
      <div id="rep-section-courses" className="rep-group" role="region" aria-labelledby="rep-nav-courses" hidden={panelSection !== "courses"}>
      {/* Department courses (read-only) */}
      <div className="rounded-2xl border border-border-light bg-card-light p-5">
        <h2 className="mb-3 text-sm font-semibold text-ink">
          Courses for {department || "your programme"}
        </h2>
        {deptCourses.length === 0 ? (
          <p className="text-sm text-ink-muted">
            No published courses yet. Request one below for admin approval.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {deptCourses.map((c) => (
              <li
                key={c.id}
                className="flex flex-wrap items-center gap-2 rounded-lg bg-surface-light px-3 py-2 text-sm"
              >
                <span className="font-semibold text-teal">{c.code}</span>
                <span className="text-ink">{c.title}</span>
                {c.level && (
                  <span className="text-xs text-ink-muted">{c.level}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Request new course */}
      <form
        onSubmit={requestAddCourse}
        className="space-y-3 rounded-2xl border border-border-light bg-card-light p-5"
      >
        <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
          <BookOpen size={16} className="text-teal" /> Request new course
        </h2>
        <p className="text-xs text-ink-muted">
          Admin must approve. After approval, students in{" "}
          <strong>{department || "your programme"}</strong> get this as a free
          programme course.
        </p>
        <input
          value={cCode}
          onChange={(e) => setCCode(e.target.value)}
          placeholder="Course code e.g. CSC101"
          className={field}
          required
        />
        <input
          value={cTitle}
          onChange={(e) => setCTitle(e.target.value)}
          placeholder="Course title"
          className={field}
          required
        />
        <select
          value={cLevel}
          onChange={(e) => setCLevel(e.target.value)}
          className={field}
        >
          {LEVELS.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
        <textarea
          value={cDesc}
          onChange={(e) => setCDesc(e.target.value)}
          rows={2}
          placeholder="Description (optional)"
          className={field}
        />
        <button
          type="submit"
          disabled={cBusy || !department}
          className="inline-flex items-center gap-2 rounded-full bg-teal px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
        >
          {cBusy ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <Send size={15} />
          )}
          Submit course for admin approval
        </button>
      </form>

      </div>
      <div id="rep-section-materials" className="rep-group rep-material-layout" role="region" aria-labelledby="rep-nav-materials" hidden={panelSection !== "materials"}>
      {/* Upload material for a course or the programme group */}
      <form onSubmit={uploadMaterial} className="space-y-3 rounded-2xl border border-border-light bg-card-light p-5">
        <h2 className="text-sm font-semibold text-ink">Publish new material</h2>
        <p className="text-xs text-ink-muted">No admin approval is required. Publish a file directly to a course, or post it to your programme group so all students in {department || "this programme"} can access it.</p>

        <div className="flex flex-wrap gap-2 text-xs font-medium">
          <button
            type="button"
            onClick={() => setMatScope("course")}
            className={`rounded-lg px-3 py-1.5 ${matScope === "course" ? "bg-teal-soft text-teal" : "bg-surface-light text-ink-muted"}`}
          >
            Course
          </button>
          <button
            type="button"
            onClick={() => setMatScope("department")}
            className={`rounded-lg px-3 py-1.5 ${matScope === "department" ? "bg-teal-soft text-teal" : "bg-surface-light text-ink-muted"}`}
          >
            Programme group
          </button>
        </div>

        {matScope === "course" ? (
          <select aria-label="Programme course" value={matCourseId} onChange={(e) => setMatCourseId(e.target.value)} className={field} required>
            <option value="">Select course</option>
            {deptCourses.map((c) => (
              <option key={c.id} value={c.id}>{c.code} — {c.title}</option>
            ))}
          </select>
        ) : (
          <div className="rounded-xl border border-border-light bg-surface-light px-3 py-2 text-sm text-ink">
            Programme group: <span className="font-semibold text-ink">{department || "Your programme"}</span>
            {level ? ` · ${level}` : ""}
          </div>
        )}

        <label className="rep-field-label">Material title<input ref={materialTitleRef} aria-label="Material title" value={matTitle} onChange={(e) => setMatTitle(e.target.value)} placeholder="Material title" className={field} required /></label>
        <label className="rep-file-label"><Upload size={20} /><span>Choose a file <small>PDF, Word, slides or images</small></span><input aria-label="Material file" type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,image/*" onChange={(e) => setMatFile(e.target.files?.[0] || null)} /></label>
        {matProgress > 0 && matProgress < 100 && <p className="text-xs">Upload {matProgress}%</p>}
        <button type="submit" disabled={matBusy} className="inline-flex items-center gap-2 rounded-full bg-teal px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
          {matBusy ? "Uploading…" : matScope === "course" ? "Publish material" : "Publish to programme group"}
        </button>
      </form>

      {authMode === "api" && (
        <section className="space-y-3 rounded-2xl border border-border-light bg-card-light p-5">
          <h2 className="text-sm font-semibold text-ink">Published materials</h2>
          {materialsLoading && <p role="status" className="rep-list-state">Loading your materials…</p>}
          {materialsError && <p role="alert" className="rep-list-state">{materialsError} <button type="button" onClick={() => setMaterialsAttempt((n) => n + 1)} className="underline">Retry materials</button></p>}
          {!materialsLoading && !materialsError && !repMaterials.length && <div className="rep-empty"><BookOpen size={24} /><h3>Your resources, ready for class</h3><p>Publish your first material. Students in your programme and level can read it immediately.</p></div>}
          {repMaterials.map((document) => (
            <div key={document.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-light bg-surface-light px-3 py-2">
              <div><p className="text-sm font-medium text-ink">{document.title}</p><p className="text-xs text-ink-muted">{document.course?.code || "Unassigned"} · {document.status === "approved" ? "Published" : document.status || "Published"}</p></div>
              <button type="button" onClick={() => requestMaterialDelete(document)} className="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-600">Request delete</button>
            </div>
          ))}
        </section>
      )}

      </div>
      <div id="rep-section-schedule" className="rep-group" role="region" aria-labelledby="rep-nav-schedule" hidden={panelSection !== "schedule"}>
      {/* Schedule class */}
      <form
        onSubmit={scheduleClass}
        className="space-y-4 rounded-2xl border border-border-light bg-card-light p-5"
      >
        <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
          <CalendarPlus size={16} className="text-teal" /> Schedule class
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs text-ink-muted">Title *</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Week 5 — Tutorial"
              className={field}
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-muted">
              Course code (optional)
            </label>
            <input
              value={courseCode}
              onChange={(e) => setCourseCode(e.target.value)}
              placeholder="CSC101"
              className={field}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-muted">Venue</label>
            <input
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="LT1 / Zoom link"
              className={field}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-muted">Start *</label>
            <input
              type="datetime-local"
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              className={field}
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-muted">End</label>
            <input
              type="datetime-local"
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
              className={field}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs text-ink-muted">Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className={field}
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={busy || !department}
          className="inline-flex items-center gap-2 rounded-full bg-teal px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
        >
          {busy ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <Send size={15} />
          )}
          Schedule & notify your level
        </button>
      </form>

      {/* My scheduled classes */}
      <div className="rounded-2xl border border-border-light bg-card-light p-5">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink">
          <Bell size={16} className="text-teal" /> My scheduled classes
        </h2>
        {myClasses.length === 0 && (
          <p className="text-sm text-ink-muted">No classes scheduled yet.</p>
        )}
        <div className="space-y-2">
          {myClasses.map((ev) => {
            const start = ev.startsAt?.toDate?.() || ev.startsAt;
            return (
              <div
                key={ev.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border-light bg-surface-light px-3 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-ink">{ev.title}</p>
                  <p className="text-xs text-ink-muted">
                    {[
                      ev.courseCode,
                      start && new Date(start).toLocaleString(),
                      ev.venue,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => cancelClass(ev)}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                >
                  <Trash2 size={13} /> Cancel class
                </button>
              </div>
            );
          })}
        </div>
      </div>

      </div>
      <div id="rep-section-requests" className="rep-group" role="region" aria-labelledby="rep-nav-requests" hidden={panelSection !== "requests"}>
      {/* My requests (status + admin note) */}
      <div className="rounded-2xl border border-border-light bg-card-light p-5">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink">
          <Inbox size={16} className="text-teal" /> My requests
        </h2>
        {myRequests.length === 0 && (
          <p className="text-sm text-ink-muted">No course/material requests yet.</p>
        )}
        <div className="space-y-2">
          {myRequests.map((r) => (
            <div
              key={r.id}
              className="rounded-xl border border-border-light bg-surface-light px-3 py-3"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-ink">{r.title}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[0.7rem] font-semibold ${
                    r.status === "approved"
                      ? "bg-teal-soft text-teal"
                      : r.status === "rejected"
                        ? "bg-red-50 text-red-600"
                        : "bg-amber-50 text-amber-700"
                  }`}
                >
                  {r.status || "pending"}
                </span>
              </div>
              {(r.reviewNote || r.adminNote) && (
                <p className="mt-2 text-xs text-ink-muted">
                  <strong>Admin:</strong> {r.reviewNote || r.adminNote}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
      </div>
      <ScheduleClassModal
        open={showSchedule}
        onClose={(ok) => {
          setShowSchedule(false);
          if (ok) setMsg("Class scheduled. Students in your level will see it.");
        }}
        department={department}
        program={department}
        level={level}
        faculty={faculty}
        user={user}
        authorName={displayLabel(profile, user?.email || "Course Rep")}
        authMode={authMode}
      />
      <CreateAnnouncementModal
        open={showAnnounce}
        onClose={(ok) => {
          setShowAnnounce(false);
          if (ok) setMsg("Announcement posted to your programme feed.");
        }}
        department={department}
        program={department}
        level={level}
        faculty={faculty}
        user={user}
        authMode={authMode}
        authorName={displayLabel(profile, user?.email || "Course Rep")}
      />
      <AiCourseImportModal
        open={showAiImport}
        onClose={() => setShowAiImport(false)}
        mode="request"
        defaultFaculty={faculty}
        defaultDepartment={department}
      />
    </div>
  );
}