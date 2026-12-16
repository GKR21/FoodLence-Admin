import React from "react";
const actions = { I: "Created", U: "Updated", D: "Removed" };
export default function ChangeHistory({ data, trail, history }) {
  return (
    <article className="kbHistory">
      <h2>Knowledge base changes</h2>
      <p>
        Expand an entry to compare saved values. Earlier database changes may
        have no dashboard administrator recorded.
      </p>
      {data.items.map((e) => {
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
      {!data.items.length && <p className="note">No entries yet.</p>}
      <footer className="row">
        <button
          className="outline"
          disabled={!trail.length}
          onClick={() => history(trail.slice(0, -1))}
        >
          Newer
        </button>
        <button
          className="outline"
          disabled={!data.has_more}
          onClick={() => history([...trail, data.items.at(-1).log_id])}
        >
          Older
        </button>
      </footer>
    </article>
  );
}
