import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { coursesApi, questionsApi } from "../lib/api";

// Shared refreshes keep imports, the builder and mounted practice lists in sync.
const courseSubscribers = new Set();
const questionSubscribers = new Set();
export async function refreshCbtCourses() {
  const { courses = [] } = await coursesApi.list();
  const list = [...courses].sort((a, b) => String(a.code || "").localeCompare(String(b.code || "")));
  courseSubscribers.forEach((fn) => fn(list));
  return list;
}
export async function refreshCbtQuestions() {
  const { questions = [] } = await questionsApi.list();
  questionSubscribers.forEach((fn) => fn(questions));
  return questions;
}

/** API-only learning data. Questions are opt-in; failed loads remain retryable. */
export function useCbtData({ withQuestions = false } = {}) {
  const { authMode, user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [questionsLoading, setQuestionsLoading] = useState(withQuestions);
  const [coursesError, setCoursesError] = useState("");
  const [questionsError, setQuestionsError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (authMode !== "api") { setCourses([]); setCoursesLoading(false); return; }
    let alive = true;
    const receive = (list) => { if (alive) setCourses(list); };
    courseSubscribers.add(receive);
    setCoursesLoading(true); setCoursesError("");
    refreshCbtCourses().catch((error) => { if (alive) setCoursesError(error.message || "Could not load courses."); })
      .finally(() => { if (alive) setCoursesLoading(false); });
    return () => { alive = false; courseSubscribers.delete(receive); };
  }, [authMode, user?.uid, attempt]);

  useEffect(() => {
    setQuestions([]); setQuestionsError("");
    if (!withQuestions || authMode !== "api") { setQuestionsLoading(false); return; }
    let alive = true;
    const receive = (list) => { if (alive) setQuestions(list); };
    questionSubscribers.add(receive);
    setQuestionsLoading(true);
    refreshCbtQuestions().catch((error) => { if (alive) setQuestionsError(error.message || "Could not load practice questions."); })
      .finally(() => { if (alive) setQuestionsLoading(false); });
    return () => { alive = false; questionSubscribers.delete(receive); };
  }, [authMode, user?.uid, withQuestions, attempt]);

  /** Unique course codes that actually have questions */
  const practiceSets = useMemo(() => {
    const map = new Map();

    for (const q of questions) {
      const key = q.courseCode || "GENERAL";
      if (!map.has(key)) {
        map.set(key, {
          courseCode: key,
          courseTitle: q.courseTitle || key,
          faculty: q.faculty || "",
          department: q.department || "",
          level: q.level || "",
          topics: new Set(),
          questionCount: 0,
          difficulties: { easy: 0, medium: 0, hard: 0 },
        });
      }
      const entry = map.get(key);
      entry.questionCount += 1;
      if (q.topic) entry.topics.add(q.topic);
      if (q.difficulty && entry.difficulties[q.difficulty] !== undefined) {
        entry.difficulties[q.difficulty] += 1;
      }
    }

    // Enrich with course metadata when available
    for (const c of courses) {
      if (map.has(c.code)) {
        const entry = map.get(c.code);
        entry.courseTitle = c.title || entry.courseTitle;
        entry.faculty = c.faculty || entry.faculty;
        entry.department = c.department || entry.department;
        entry.level = c.level || entry.level;
        entry.semester = c.semester;
        entry.thumbnailUrl = c.thumbnailUrl;
      }
    }

    return Array.from(map.values())
      .map((e) => ({
        ...e,
        topics: Array.from(e.topics).sort(),
      }))
      .sort((a, b) => a.courseCode.localeCompare(b.courseCode));
  }, [courses, questions]);

  return {
    courses,
    questions,
    practiceSets,
    loading: coursesLoading || (withQuestions && questionsLoading),
    error: coursesError || questionsError,
    retry: () => setAttempt((value) => value + 1),
  };
}
