import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { adminStatsApi, documentsApi, activityApi, subscriptionsApi } from "../lib/api";

/**
 * Live admin dashboard data.
 *
 * Uses API totals for user counts and growth, independent of the directory page limit.
 * Failures are shown on the dashboard with a retry action.
 */
export function useDashboardData() {
  const { authMode } = useAuth();
  const [overview, setOverview] = useState(null);
  const [growthCounts, setGrowthCounts] = useState([]);
  const [documentsCount, setDocumentsCount] = useState(0);
  const [activeSubscriptions, setActiveSubscriptions] = useState(0);
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadApi = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [overviewResult, growthResult, documentResult, activityResult, subscriptionResult] =
        await Promise.allSettled([
          adminStatsApi.overview(),
          adminStatsApi.growth(6),
          documentsApi.list(),
          activityApi.list("limit=6"),
          subscriptionsApi.count(),
        ]);
      if (overviewResult.status === "rejected" || growthResult.status === "rejected") {
        throw overviewResult.status === "rejected" ? overviewResult.reason : growthResult.reason;
      }

      const overviewData = overviewResult.value;
      const growthData = growthResult.value;
      const documentData = documentResult.status === "fulfilled" ? documentResult.value : {};
      const activityData = activityResult.status === "fulfilled" ? activityResult.value : {};
      const subscriptionData = subscriptionResult.status === "fulfilled" ? subscriptionResult.value : {};
      for (const [label, result] of [
        ["dashboard totals", overviewResult],
        ["dashboard growth", growthResult],
        ["documents", documentResult],
        ["activity", activityResult],
        ["subscriptions", subscriptionResult],
      ]) {
        if (result.status === "rejected" && label !== "dashboard totals" && label !== "dashboard growth") {
          console.error(`Failed to load admin dashboard ${label}`, result.reason);
        }
      }
      setOverview(overviewData);
      setGrowthCounts(growthData.months || []);
      setDocumentsCount((documentData.documents || []).length);
      setRecentActivity(activityData.activities || activityData.activity || []);
      setActiveSubscriptions(subscriptionData.count || 0);
    } catch (err) {
      console.error("[useDashboardData] API load failed:", err);
      setOverview(null);
      setGrowthCounts([]);
      setDocumentsCount(0);
      setRecentActivity([]);
      setActiveSubscriptions(0);
      setError(err.message || "Failed to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authMode !== "api") return undefined;

    loadApi();
    return undefined;
  }, [authMode, loadApi]);

  const kpis = useMemo(() => {
    return {
      totalUsers: overview?.totalUsers ?? 0,
      activeAgents: overview?.activeAgents ?? 0,
      documentsUploaded: documentsCount,
      activeSubscriptions,
    };
  }, [overview, documentsCount, activeSubscriptions]);

  const freeVsPaid = useMemo(() => {
    const paid = overview?.paid || 0;
    const free = overview?.free || 0;
    const total = overview?.totalUsers || 1;
    return {
      paid,
      free,
      paidPct: Math.round((paid / total) * 100),
      freePct: Math.round((free / total) * 100),
    };
  }, [overview]);

  const userGrowth = useMemo(() => {
    const total = overview?.totalUsers || 0;
    let running = Math.max(0, total - growthCounts.reduce((sum, month) => sum + month.count, 0));
    return growthCounts.map(({ month, count }) => {
      running += count;
      const date = new Date(`${month}-01T00:00:00Z`);
      return {
        label: date.toLocaleString("default", { month: "short", timeZone: "UTC" }),
        users: running,
        new: count,
      };
    });
  }, [growthCounts, overview]);

  return { kpis, freeVsPaid, userGrowth, recentActivity, loading, error, retry: loadApi };
}
