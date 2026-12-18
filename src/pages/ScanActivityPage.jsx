import { ScanInsights } from "../components/Insights";
import React, { useState } from "react";
import { ArrowUpDown } from "lucide-react";
import { num } from "../utils/format";
export default function ScanActivityPage({ data }) {
  const { daily } = data;
  const [sort, set] = useState(["day", -1]);
  const [page, go] = useState(0);
  const perPage = 10;
  const start = page * perPage;
  const [key, dir] = sort;
  const [activeOnly, setActiveOnly] = useState(false);
  const rows = daily.filter((d) => !activeOnly || d.scans > 0).sort(
    (a, b) => dir * (a[key] > b[key] ? 1 : a[key] < b[key] ? -1 : 0),
  );
  return (
    <>
      <ScanInsights data={data} />
      <article>
        <h2>Daily breakdown</h2>
        <p>
          Completed scans by UTC date. Low confidence can occur with any safety
          result.
        </p>
        <div className="recentFilters row">
          <button
            className="outline"
            aria-pressed={activeOnly}
            onClick={() => {
              setActiveOnly(!activeOnly);
              go(0);
            }}
          >
            Hide days without scans
          </button>
          <p role="status">{rows.length} of {daily.length} days</p>
        </div>
        <div className="scroll">
          <table aria-label="Daily scan totals">
            <thead>
              <tr>
                {Object.entries({
                  day: "Date",
                  scans: "Scans",
                  safe: "Safe",
                  caution: "Caution",
                  unsafe: "Unsafe",
                  low_confidence: "Low confidence",
                }).map(([k, name]) => (
                  <th
                    scope="col"
                    key={k}
                    aria-sort={
                      key === k
                        ? dir === 1
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                  >
                    <button
                      onClick={() => {
                        set([k, k === key ? -dir : -1]);
                        go(0);
                      }}
                    >
                      {name}
                      {key === k ? (
                        dir === 1 ? (
                          " ↑"
                        ) : (
                          " ↓"
                        )
                      ) : (
                        <ArrowUpDown size={14} />
                      )}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.slice(start, start + perPage).map((d) => (
                <tr key={d.day}>
                  <td>{d.day}</td>
                  <td>
                    <b>{num(d.scans)}</b>
                  </td>
                  <td>{num(d.safe)}</td>
                  <td>{num(d.caution)}</td>
                  <td>{num(d.unsafe)}</td>
                  <td>{num(d.low_confidence)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!rows.length && <p className="note">No days with completed scans.</p>}
        {rows.length > perPage && (
          <footer className="row">
            <span>
              {start + 1}–{Math.min(start + perPage, rows.length)} of{" "}
              {rows.length} days
            </span>
            <button
              className="outline"
              disabled={!page}
              onClick={() => go(page - 1)}
            >
              Previous
            </button>
            <button
              className="outline"
              disabled={start + perPage >= rows.length}
              onClick={() => go(page + 1)}
            >
              Next
            </button>
          </footer>
        )}
      </article>
    </>
  );
}
