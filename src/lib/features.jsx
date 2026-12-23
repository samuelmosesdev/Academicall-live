import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { API_BASE } from "./api";

const CACHE_KEY = "ac.features.off";
const readCache = () => {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "[]");
    return Array.isArray(cached) ? cached : [];
  } catch {
    return [];
  }
};

const FeaturesContext = createContext({ isOn: () => true });

export function FeaturesProvider({ children }) {
  const [off, setOff] = useState(readCache);

  const reload = useCallback(async () => {
    try {
      const token = localStorage.getItem("academicall_token");
      const response = await fetch(`${API_BASE}/features`, {
        cache: "no-store",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!response.ok) throw new Error(`Feature settings request failed (${response.status})`);
      const data = await response.json();
      const next = Array.isArray(data.off) ? data.off : [];
      setOff(next);
      localStorage.setItem(CACHE_KEY, JSON.stringify(next));
    } catch (error) {
      console.error("Could not load feature settings; using the last known settings.", error);
    }
  }, []);

  useEffect(() => {
    reload();
    const onFocus = () => reload();
    window.addEventListener("focus", onFocus);
    window.addEventListener("ac:signed-in", onFocus);
    const interval = window.setInterval(reload, 5 * 60_000);
    return () => {
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("ac:signed-in", onFocus);
      window.clearInterval(interval);
    };
  }, [reload]);

  const value = useMemo(() => {
    const disabled = new Set(off);
    return { isOn: (key) => !key || !disabled.has(key) };
  }, [off]);

  return <FeaturesContext.Provider value={value}>{children}</FeaturesContext.Provider>;
}

export const useFeatures = () => useContext(FeaturesContext);
