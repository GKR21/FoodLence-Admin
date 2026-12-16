import React, { useState } from "react";
import { Search } from "lucide-react";
const actions = { I: "Created", U: "Updated", D: "Removed" };
export default function ChangeHistory({ data, trail, history }) {
  const [query, setQuery] = useState("");
  const [action, setAction] = useState("");
  const term = query.trim().toLowerCase();
  const visible = (data?.items ?? []).filter((event) => {
    if (action && action !== event.operation) return false;
    return [
      event.ingredient,
      event.allergen,
      event.actor,
      event.record_id,
      event.table_name.slice(3).replaceAll("_", " "),
      "#" + event.log_id,
    ].some((value) => String(value ?? "").toLowerCase().includes(term));
  });

  return (
    <article className="kbHistory">
      <h2>Knowledge base changes</h2>
      <p>
        Expand an entry to compare saved values. Earlier database changes may
        have no dashboard administrator recorded.
      </p>
      <div className="row kbTools historyTools">
        <label>
          <Search />
          <input
            type="search"
            aria-label="Search changes on this page"
            placeholder="Search this page by record, author or event ID"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <select
          aria-label="Change type"
          value={action}
          onChange={(e) => setAction(e.target.value)}
        >
          <option value="">All changes</option>
          {Object.entries(actions).map(([code, name]) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </select>
      </div>
      {visible.map((e) => {
        const old = e.old_data || {},
          next = e.new_data || {};
        const keys = [
          ...new Set([...Object.keys(old), ...Object.keys(next)]),
        ].filter(
          (k) =>
            old[k] !== next[k] &&
            ![
              "updated_at",
              "created_at",
              "normalised_alias",
              "normalised_name",
            ].includes(k),
        );
        return (
          <details key={e.log_id}>
            <summary>
              <span>
                <b>{e.ingredient || e.allergen || e.record_id}</b> ·{" "}
                {actions[e.operation]}
                <p>
                  {e.table_name.slice(3).replaceAll("_", " ")}{" "}
                  {e.ingredient && e.allergen ? " · " + e.allergen : ""}
                </p>
              </span>
              <span>
                {e.actor ||
                  (e.actor_id ? "Former administrator" : "Database change")}
                <p>
                  {new Date(e.changed_at).toLocaleString("en-GB", {
                    timeZone: "UTC",
                  })}{" "}
                  UTC
                </p>
              </span>
            </summary>
            <p>
              Event #{e.log_id} · {e.actor_id || "No dashboard actor recorded"}
            </p>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Field</th>
                    <th>Before</th>
                    <th>After</th>
                  </tr>
                </thead>
                <tbody>
                  {keys.map((k) => (
                    <tr key={k}>
                      <td>{k.replaceAll("_", " ")}</td>
                      <td>{String(old[k] ?? "—")}</td>
                      <td>{String(next[k] ?? "—")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!keys.length && <p>No content changes.</p>}
          </details>
        );
      })}
      <p role="status">
        {!data
          ? "Loading changes…"
          : !data.items.length
            ? "No entries on this page."
            : visible.length + " of " + data.items.length + " changes on this page"}
      </p>
      <footer className="row">
        <button
          className="outline"
          disabled={!data || !trail.length}
          onClick={() => history(trail.slice(0, -1))}
        >
          Newer
        </button>
        <button
          className="outline"
          disabled={!data?.has_more}
          onClick={() => history([...trail, data.items.at(-1).log_id])}
        >
          Older
        </button>
      </footer>
    </article>
  );
}
