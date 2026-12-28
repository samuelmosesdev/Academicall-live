import { watchNotifications } from "../lib/notificationRefresh";
import { useCallback, useEffect, useState, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { notificationsApi } from "../lib/api";

/** Live count of unread admin notifications (e.g. new signups, failed payments). */
export function useNotifications() {
  const { authMode, user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  const generation = useRef(0);
  const refresh = useCallback(() => {
    const request = ++generation.current;
    if (authMode !== "api") {
      setUnreadCount(0);
      return;
    }
    notificationsApi.listAdmin()
      .then(({ unreadCount = 0 }) => { if (request === generation.current) setUnreadCount(unreadCount); })
      .catch(() => {});
  }, [authMode, user?.uid, user?.id]);

  useEffect(() => {
    refresh();
    setUnreadCount(0);
    const off = watchNotifications(refresh);
    return () => { generation.current++; off(); };
  }, [refresh]);

  return { unreadCount, refresh };
}
