import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  where,
  limit,
  updateDoc,
} from "firebase/firestore";
import { ArrowLeft, Ban, CheckCircle2, KeyRound, ScrollText } from "lucide-react";
import { db } from "../firebase/config";
import { useAuth } from "../context/AuthContext";
import { isAdmin, isManager, ROLE_LABELS } from "../lib/roles";
import { logActivity } from "../lib/activityLog";
import { activityApi, usersApi } from "../lib/api";

export default function AdminStaffActivity() {
  const { staffId } = useParams();
  const { user, profile, authMode } = useAuth();
  const navigate = useNavigate();
  const [staffMember, setStaffMember] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const allowed = isAdmin(profile) || isManager(profile);

  useEffect(() => {
    if (!staffId || !allowed) return;
    if (authMode === "api") {
      usersApi.get(staffId).then(({ user: item }) => setStaffMember(item)).catch(() => setStaffMember(null));
      return;
    }
    return onSnapshot(doc(db, "users", staffId), (snap) => {
      setStaffMember(snap.exists() ? { id: snap.id, ...snap.data() } : null);
    });
  }, [staffId, allowed, authMode]);

  useEffect(() => {
    if (!staffId || !allowed) return;
    if (authMode === "api") {
      activityApi
        .list(`staffId=${encodeURIComponent(staffId)}`)
        .then((response) => {
          setLogs(response.activities || response.activity || []);
          setLoading(false);
        })
        .catch(() => setLoading(false));
      return;
    }
    const q = query(
      collection(db, "activityLog"),
      where("actorUid", "==", staffId),
      orderBy("createdAt", "desc"),
      limit(100)
    );
    return onSnapshot(
      q,
      (snap) => {
        setLogs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      () => {
        // fallback without composite index
        const q2 = query(collection(db, "activityLog"), orderBy("createdAt", "desc"), limit(200));
        return onSnapshot(q2, (snap) => {
          const list = snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .filter((l) => l.actorUid === staffId);
          setLogs(list);
          setLoading(false);
        });
      }
    );
  }, [staffId, allowed, authMode]);

  if (!allowed) {
    return <p className="text-sm text-text-muted">Only Admin and manager can view staff activity.</p>;
  }

  async function toggleSuspend() {
    if (!staffMember || !isAdmin(profile)) return;
    const next = staffMember.status === "suspended" ? "active" : "suspended";
    if (authMode === "api") await usersApi.update(staffMember.id, { status: next });
    else await updateDoc(doc(db, "users", staffMember.id), { status: next });
    await logActivity({
      actorUid: user.uid,
      actorName: profile?.name || user.email,
      action: next === "suspended" ? "staffMember.suspend" : "staffMember.activate",
      targetUid: staffMember.id,
      targetName: staffMember.name || staffMember.email,
    });
  }

  async function requirePassword() {
    if (!staffMember || !isAdmin(profile)) return;
    if (authMode === "api") await usersApi.update(staffMember.id, { mustChangePassword: true });
    else await updateDoc(doc(db, "users", staffMember.id), { mustChangePassword: true });
    await logActivity({
      actorUid: user.uid,
      actorName: profile?.name || user.email,
      action: "staffMember.force_password",
      targetUid: staffMember.id,
      targetName: staffMember.name || staffMember.email,
    });
  }

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => navigate("/admin/staff")}
        className="inline-flex items-center gap-1 text-sm text-text-secondary hover:text-text-primary"
      >
        <ArrowLeft size={16} /> All staff
      </button>

      {staffMember && (
        <div className="rounded-2xl border border-border-subtle bg-bg-panel p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-lg font-semibold text-text-primary">
                {staffMember.name || staffMember.email}
              </h1>
              <p className="text-sm text-text-muted">
                {ROLE_LABELS[staffMember.role] || staffMember.role} · {staffMember.email}
              </p>
              <p className="mt-1 text-xs text-text-muted">
                Status: {staffMember.status || "active"}
                {staffMember.mustChangePassword ? " · Must change password" : ""}
              </p>
            </div>
            {isAdmin(profile) && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={requirePassword}
                  className="inline-flex items-center gap-1 rounded-lg border border-border-subtle px-3 py-1.5 text-xs"
                >
                  <KeyRound size={14} /> Require password change
                </button>
                <button
                  type="button"
                  onClick={toggleSuspend}
                  className="inline-flex items-center gap-1 rounded-lg border border-border-subtle px-3 py-1.5 text-xs"
                >
                  {staffMember.status === "suspended" ? (
                    <>
                      <CheckCircle2 size={14} /> Activate
                    </>
                  ) : (
                    <>
                      <Ban size={14} /> Suspend
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-border-subtle bg-bg-panel">
        <div className="flex items-center gap-2 border-b border-border-subtle px-4 py-3">
          <ScrollText size={16} className="text-accent" />
          <h2 className="text-sm font-semibold text-text-primary">Activity (with ref numbers)</h2>
        </div>
        {loading && <p className="px-4 py-8 text-center text-sm text-text-muted">Loading…</p>}
        {!loading && logs.length === 0 && (
          <p className="px-4 py-8 text-center text-sm text-text-muted">No activity recorded yet.</p>
        )}
        <ul className="divide-y divide-border-subtle">
          {logs.map((l) => (
            <li key={l.id} className="px-4 py-3">
              <p className="text-sm font-medium text-text-primary">{l.action}</p>
              <p className="text-xs text-text-muted">
                {l.targetName ? `Target: ${l.targetName}` : null}
                {l.reference && (
                  <span className="ml-2 font-mono text-accent">Ref: {l.reference}</span>
                )}
              </p>
              <p className="text-xs text-text-muted">
                {l.createdAt?.toDate
                  ? l.createdAt.toDate().toLocaleString()
                  : ""}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
