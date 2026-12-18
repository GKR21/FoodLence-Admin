import React from "react";
import { ScanLine, CircleHelp, TriangleAlert, Cpu } from "lucide-react";
import { flaggedCount } from "../api/admin";
import MetricCards from "../components/MetricCards";
import { percent, ratio } from "../utils/format";

export default function PredictionsPage({ data, filter, change, query, search }) {
  const term = query.trim().toLowerCase();
  const rows = data.items.filter((row) =>
    [row.phrase, row.slug, row.method, row.version].some((value) =>
      value?.toLowerCase().includes(term),
    ),
  );
  const total = flaggedCount(data, filter.kind);
  const versions = [
    ...new Set([
      ...data.versions,
      ...(filter.version === "*" ? [] : [filter.version]),
    ]),
  ];
  return (
    <>
      <div className="monitorFilters row">
        <label>
          Recorded model
          <select
            value={filter.version}
            onChange={(e) => change({ version: e.target.value })}
          >
            <option value="*">All versions</option>
            {versions.map((v) => (
              <option key={v} value={v}>
                {v || "No version recorded"}
              </option>
            ))}
          </select>
        </label>
        <label>
          Show mentions
          <select
            value={filter.kind}
            onChange={(e) => change({ kind: e.target.value })}
          >
            <option value="all">All flagged mentions</option>
            <option value="low">Low match score</option>
            <option value="unmatched">Unmatched</option>
          </select>
        </label>
      </div>
      <MetricCards
        items={[
          [
            "Flagged scans",
            data.flagged_scans,
            ScanLine,
            "Out of " + data.scans + " completed scans",
          ],
          [
            "Unmatched",
            data.unmatched,
            CircleHelp,
            data.mentions
              ? ratio(data.unmatched, data.mentions) + " of mentions"
              : "No stored mentions",
          ],
          [
            "Low score",
            data.low,
            TriangleAlert,
            "Best match below " + percent(data.threshold),
          ],
          [
            "Model matches",
            data.model_matches,
            Cpu,
            "Out of " + data.mentions + " mentions",
          ],
        ]}
      />
      <article>
        <h2>Mentions to investigate</h2>
        <p>
          Scan flags come from the original scan. This list checks each
          ingredient’s best saved match against the current threshold. Low
          scores and unmatched phrases do not establish a mistake.
        </p>
        <p className="note">
          The mention filter only changes the table. Scores can come from the
          knowledge base or the model. Reviewing this page never delays a scan.
        </p>
        <input
          type="search"
          className="mentionSearch"
          aria-label="Search mentions on this page"
          placeholder="Search this page by phrase, match or method"
          value={query}
          onChange={(event) => search(event.target.value)}
        />
        <div className="recentFilters row">
          <p role="status">
            {rows.length} of {data.items.length} on this page · {total} flagged in selection
          </p>
          {query && (
            <button className="detailsButton" onClick={() => search("")}>
              Clear search
            </button>
          )}
        </div>
        {rows.length ? (
          <div className="scroll">
            <table aria-label="Flagged mentions">
              <thead>
                <tr>
                  {[
                    "Time (UTC)",
                    "OCR phrase",
                    "Signal",
                    "Best match",
                    "Method",
                    "Score",
                    "Version",
                  ].map((h) => (
                    <th scope="col" key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    <td>
                      {new Date(r.time)
                        .toISOString()
                        .slice(0, 16)
                        .replace("T", " ")}
                    </td>
                    <td className="fragment">
                      {r.phrase}
                      {r.precautionary && <p>Precautionary</p>}
                    </td>
                    <td>
                      <span className={"signal " + r.flag}>
                        {r.flag === "low" ? "Low score" : "Unmatched"}
                      </span>
                    </td>
                    <td>{r.slug || "—"}</td>
                    <td>{r.method || "—"}</td>
                    <td>{r.score == null ? "—" : percent(r.score)}</td>
                    <td className="fragment">{r.version || "Unrecorded"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="note">
            {!data.scans
              ? "No completed scans for this selection."
              : !total
                ? "No flagged mentions for this selection."
                : "No matching mentions on this page."}
          </p>
        )}
        <footer className="row">
          <button
            className="outline"
            disabled={filter.page <= 1}
            onClick={() => change({ page: filter.page - 1 })}
          >
            Previous
          </button>
          <span>
            Page {filter.page} of {Math.max(1, Math.ceil(total / 20))}
          </span>
          <button
            className="outline"
            disabled={filter.page >= 100000 || filter.page * 20 >= total}
            onClick={() => change({ page: filter.page + 1 })}
          >
            Next
          </button>
        </footer>
      </article>
    </>
  );
}
