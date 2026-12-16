import { useState, useEffect } from "react";
import { getOverview, searchUsers } from "../api/admin";
export default function useDashboard(session, exit) {
  const [tab, select] = useState("overview");
  const [days, range] = useState(7);
  const [filter, search] = useState({ page: 1, query: "" });
  const [data, update] = useState(session.overview);
  const [error, fail] = useState("");
  const [revision, refresh] = useState(0);
  const tokens = session.tokens;
  useEffect(() => {
    const timer = setTimeout(
      () => exit("Session expired. Sign in again."),
      tokens.expires_in * 1000,
    );
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!revision || tab === "quality") return;
    const controller = new AbortController();
    const request =
      tab === "users"
        ? searchUsers(tokens, filter, controller.signal)
        : getOverview(tokens, days, controller.signal);
    request
      .then((value) => {
        if (!controller.signal.aborted) update(value);
      })
      .catch((e) => {
        if (controller.signal.aborted) return;
        if ([401, 403].includes(e.status)) exit("Access expired or revoked.");
        else fail("Unable to load data. Try refreshing.");
      });
    return () => controller.abort();
  }, [revision, tab, days, filter]);
  function reload() {
    update(null);
    fail("");
    refresh((n) => n + 1);
  }
  function find(page, query = filter.query) {
    search({ page, query });
    reload();
  }
  return { tab, select, days, range, filter, data, error, reload, find };
}
