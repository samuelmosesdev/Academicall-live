import { notificationTime } from "../lib/notificationState";
import { watchNotifications } from "../lib/notificationRefresh";
import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
  orderBy,
  limit,
  setDoc,
  updateDoc,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";
import { db } from "../firebase/config";
import { useAuth } from "../context/AuthContext";
import {
  announcementsApi,
  notificationsApi,
  STUDENT_NOTIFICATIONS_UPDATED_EVENT,
} from "../lib/api";
import { matchesAcademicScope } from "../lib/academicScope";

/**
 * Student notifications = system notifications + published announcements
 * (filtered by audience). Read state for announcements is tracked in
 * announcementReads/{uid_announcementId}.
 */
export function useStudentNotifications(showArchived = false) {
  const { user, profile, authMode } = useAuth();
  const userKey = user?.uid || user?.id;
  const [systemNotifs, setSystemNotifs] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [readMap, setReadMap] = useState({}); // { [announcementId]: true }
  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");
  const [apiUnread, setApiUnread] = useState(0);
  const generation = useRef(0);
  const refresh = useCallback(async () => {
    if (authMode !== "api" || !userKey) return;
    const request = ++generation.current;
    try {
      const data = await notificationsApi.list(showArchived);
      if (request !== generation.current) return;
      setSystemNotifs((data.notifications || []).map(item => ({...item,_type:"system"})));
      setAnnouncements(showArchived ? [] : (data.announcements || []).map(item => ({...item,_type:"announcement"})));
      setReadMap(Object.fromEntries((data.readAnnouncementIds || []).map(id => [id,true])));
      setApiUnread(data.totalUnreadCount ?? data.unreadCount ?? 0);
      setError("");
    } catch (err) {
      if (request === generation.current) setError(err.message || "Could not load notifications. Please retry.");
    } finally { if (request === generation.current) setLoading(false); }
  }, [authMode, userKey, showArchived]);
  useEffect(() => {
    generation.current++;
    setSystemNotifs([]); setAnnouncements([]); setReadMap({}); setApiUnread(0); setError(""); setLoading(true);
    if (authMode !== "api") return;
    if (!userKey) { setLoading(false); return; }
    refresh();
    const off = watchNotifications(refresh);
    return () => { generation.current++; off(); };
  }, [refresh, authMode, userKey]);

  // Firebase keeps its existing realtime path.
  useEffect(() => {
    if (authMode === "api") return;
    if (!user) return;
    const q = query(
      collection(db, "notifications"),
      where("userId", "==", user.uid),
      orderBy("createdAt", "desc"),
      limit(100)
    );
    const unsub = onSnapshot(q, (snap) => {
      setSystemNotifs(
        snap.docs
          .map((d) => ({ id: d.id, ...d.data(), _type: "system" }))
          .filter((n) => !n.archived && !n.deleted)
      );
    });
    return unsub;
  }, [user, authMode]);

  // Published announcements
  useEffect(() => {
    if (authMode === "api") return;
    const q = query(
      collection(db, "announcements"),
      where("published", "==", true),
      orderBy("createdAt", "desc"),
      limit(50)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setAnnouncements(snap.docs.map((d) => ({ id: d.id, ...d.data(), _type: "announcement" })));
        setLoading(false);
      },
      () => setLoading(false)
    );
    return unsub;
  }, [authMode]);

  // Which announcements this student has already read
  useEffect(() => {
    if (authMode === "api") return;
    if (!user) return;
    // Grows by one doc per announcement per user forever, so it must be capped.
    const q = query(
      collection(db, "announcementReads"),
      where("userId", "==", user.uid),
      limit(200)
    );
    const unsub = onSnapshot(q, (snap) => {
      const map = {};
      snap.docs.forEach((d) => {
        const data = d.data();
        if (data.announcementId) map[data.announcementId] = true;
      });
      setReadMap(map);
    });
    return unsub;
  }, [user, authMode]);

  // Filter announcements by audience + expiry
  const relevantAnnouncements = useMemo(() => {
    if (authMode === "api") return announcements;
    const now = Date.now();
    return announcements.filter((a) => {
      // Expired?
      if (a.expiresAt) {
        const exp = a.expiresAt.seconds
          ? a.expiresAt.seconds * 1000
          : new Date(a.expiresAt).getTime();
        if (exp < now) return false;
      }
      // Audience
      if (a.audience === "faculty") {
        return a.faculty && profile?.faculty === a.faculty;
      }
      if (a.audience === "level") {
        return a.level && profile?.level === a.level;
      }
      if (a.audience === "department") {
        return matchesAcademicScope(a.program || a.department, profile);
      }
      return true; // all
    });
  }, [announcements, profile, authMode]);

  // Combined feed (newest first)
  const feed = useMemo(() => {
    const annItems = relevantAnnouncements.map((a) => ({
      ...a,
      _type: "announcement",
      _read: !!readMap[a.id],
      _sort: notificationTime(a.createdAt),
    }));
    const sysItems = systemNotifs.map((n) => ({
      ...n,
      _type: "system",
      _read: n.readByUser === true,
      _sort: notificationTime(n.createdAt),
    }));
    return [...annItems, ...sysItems].sort((a, b) => b._sort - a._sort);
  }, [relevantAnnouncements, systemNotifs, readMap]);

  const unreadCount = useMemo(() => {
    if (authMode === "api") return apiUnread;
    const unreadAnn = relevantAnnouncements.filter((a) => !readMap[a.id]).length;
    const unreadSys = systemNotifs.filter((n) => !n.readByUser).length;
    return unreadAnn + unreadSys;
  }, [relevantAnnouncements, readMap, systemNotifs, authMode, apiUnread]);

  async function markAnnouncementRead(announcementId) {
    if (!user || readMap[announcementId]) return;
    if (authMode === "api") {
      await announcementsApi.markRead(announcementId);
      setReadMap((current) => ({ ...current, [announcementId]: true }));
      window.dispatchEvent(new Event(STUDENT_NOTIFICATIONS_UPDATED_EVENT));
      return;
    }
    const id = `${user.uid}_${announcementId}`;
    await setDoc(doc(db, "announcementReads", id), {
      userId: user.uid,
      announcementId,
      readAt: serverTimestamp(),
    });
  }

  async function markSystemRead(notifId) {
    if (authMode === "api") {
      await notificationsApi.markRead(notifId);
      setSystemNotifs((items) => items.map((item) => item.id === notifId ? { ...item, readByUser: true } : item));
      window.dispatchEvent(new Event(STUDENT_NOTIFICATIONS_UPDATED_EVENT));
      return;
    }
    await updateDoc(doc(db, "notifications", notifId), {
      readByUser: true,
      readAt: serverTimestamp(),
    });
  }

  async function markAllRead() {
    if (!user) return;
    if (authMode === "api") {
      await notificationsApi.markAllRead();
      await refresh();
      window.dispatchEvent(new Event(STUDENT_NOTIFICATIONS_UPDATED_EVENT));
      return;
    }
    const batch = writeBatch(db);

    // Unread announcements
    relevantAnnouncements.forEach((a) => {
      if (!readMap[a.id]) {
        const id = `${user.uid}_${a.id}`;
        batch.set(doc(db, "announcementReads", id), {
          userId: user.uid,
          announcementId: a.id,
          readAt: serverTimestamp(),
        });
      }
    });

    // Unread system notifications
    systemNotifs.forEach((n) => {
      if (!n.readByUser) {
        batch.update(doc(db, "notifications", n.id), {
          readByUser: true,
          readAt: serverTimestamp(),
        });
      }
    });

    await batch.commit();
  }

  return {
    error, refresh,
    feed,
    announcements: relevantAnnouncements,
    systemNotifs,
    unreadCount,
    loading,
    markAnnouncementRead,
    markSystemRead,
    markAllRead,
    readMap,
  };
}