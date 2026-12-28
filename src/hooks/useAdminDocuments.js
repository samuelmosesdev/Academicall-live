import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { documentsApi } from "../lib/api";

export function useAdminDocuments() {
  const { authMode } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const request = useRef(0);
  const loadApi = useCallback(async () => {
    const id = ++request.current;
    setLoading(true);
    setError("");
    try {
      const { documents: list = [] } = await documentsApi.list();
      if (id === request.current) setDocuments(list.map((document) => ({
        ...document,
        courseCode: document.course?.code || "",
        courseTitle: document.course?.title || "",
        uploadedAt: document.createdAt,
      })));
    } catch (err) {
      if (id === request.current) setError(err.message || "Could not load documents.");
      throw err;
    } finally {
      if (id === request.current) setLoading(false);
    }
  }, []);

  const cancelPending = useCallback(() => { request.current++; }, []);
  useEffect(() => {
    if (authMode === "api") loadApi().catch(() => {});
    else { setLoading(false); setDocuments([]); }
    return cancelPending;
  }, [authMode, loadApi, cancelPending]);

  return { documents, loading, error, retry: loadApi };
}
