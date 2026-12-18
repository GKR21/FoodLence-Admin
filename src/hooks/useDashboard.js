import { pages } from "../layout/navigation";
import { useState, useEffect } from "react";
import {
  getOverview,
  searchUsers,
  flaggedCount,
  getPredictions,
  getFeedback,
} from "../api/admin";
export default function useDashboard(session, exit) {
  const [tab, select] = useState("overview");
  const [days, range] = useState(7);
  const [filter, search] = useState({ page: 1, query: "" });
  const [mentionQuery, setMentionQuery] = useState("");
  const [monitor, setMonitor] = useState({
    version: "*",
    kind: "all",
    page: 1,
  });
  const [feedback, setFeedback] = useState({ status: "pending", page: 1 });
  const [data, update] = useState(session.overview);
  const [error, fail] = useState("");
  const [revision, refresh] = useState(0);
  const tokens = session.tokens;
  useEffect(() => {
    let timer;
    function checkExpiry() {
      clearTimeout(timer);
      const remaining = session.expiresAt - Date.now();
      if (remaining <= 0) {
        exit("Session expired. Sign in again.");
        return;
      }
      timer = setTimeout(checkExpiry, Math.min(remaining, 2147483647));
    }
    // Suspended tabs can wake after their timer was due.
    checkExpiry();
    document.addEventListener("visibilitychange", checkExpiry);
    window.addEventListener("pageshow", checkExpiry);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", checkExpiry);
      window.removeEventListener("pageshow", checkExpiry);
    };
  }, [session.expiresAt, exit]);
  useEffect(() => {
    if (!revision || pages[tab].kb || tab === "quality") return;
    const controller = new AbortController();
    const request =
      tab === "feedback"
        ? getFeedback(tokens, feedback.status, feedback.page, controller.signal)
        : tab === "predictions"
          ? getPredictions(tokens, days, monitor, controller.signal)
          : tab === "users"
            ? searchUsers(tokens, filter, controller.signal)
            : getOverview(tokens, days, controller.signal);
    request
      .then((value) => {
        if (controller.signal.aborted) return;
        // Counts can shrink between pages as decisions arrive or the UTC window moves.
        if (tab === "predictions" && monitor.page > 1 && !value.items.length) {
          const total = flaggedCount(value, monitor.kind);
          const last = Math.max(1, Math.ceil(total / 20));
          if (last < monitor.page) {
            setMonitor({ ...monitor, page: last });
            return;
          }
        }
        if (tab === "feedback" && feedback.page > 1 && !value.items.length) {
          const total = feedback.status === "all"
            ? Object.values(value.counts).reduce((sum, n) => sum + n, 0)
            : value.counts[feedback.status];
          const last = Math.max(1, Math.ceil(total / 20));
          if (last < feedback.page) {
            setFeedback({ ...feedback, page: last });
            return;
          }
        }
        update(value);
      })
      .catch((e) => {
        if (controller.signal.aborted) return;
        if (e.status === 401) exit("Session expired. Sign in again.");
        else if (e.status === 403) exit("Administrator access required.");
        else if (e.status === 422)
          fail("Invalid selection. Check your filters.");
        else fail("Unable to load " + pages[tab].title.toLowerCase() + ".");
      });
    return () => controller.abort();
  }, [revision, tab, days, filter, monitor, feedback, tokens, exit]);
  function reload() {
    update(null);
    fail("");
    refresh((n) => n + 1);
  }
  function find(page, query = filter.query) {
    search({ page, query });
    reload();
  }
  function changeMonitor(fields) {
    setMonitor((current) => ({ ...current, page: 1, ...fields }));
    reload();
  }
  function changeDays(value) {
    range(value);
    setMonitor((current) => ({ ...current, page: 1 }));
  }
  function changeFeedback(fields) {
    setFeedback((current) => ({ ...current, page: 1, ...fields }));
    reload();
  }
  return {
    revision,
    monitor,
    changeMonitor,
    mentionQuery,
    setMentionQuery,
    feedback,
    changeFeedback,
    tab,
    select,
    days,
    range: changeDays,
    filter,
    data,
    error,
    reload,
    find,
  };
}
