import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import { date, num } from "../utils/format";

export function comparison(value, previous) {
  if (!previous)
    return previous === 0
      ? "Previous period had zero"
      : "Comparison unavailable";
  const change = (100 * (value - previous)) / previous;
  return (change > 0 ? "+" : "") + change.toFixed(1) + "% vs previous period";
}

export function Growth({ data, open }) {
  if (!data.registrations?.length)
    return <p className="note">Update the API to see registration trends.</p>;
  const total = data.registrations.reduce((s, d) => s + d.total, 0);
  const peak = Math.max(1, ...data.registrations.map((d) => d.total));
  const last = data.registrations.at(-1);
  return (
    <div className="insights">
      <article>
        <h2>Mobile registrations</h2>
        <div className="stat row">
          <b>{num(total)}</b>
          <p>{comparison(total, data.previous?.registrations)}</p>
        </div>
        <div className="bars">
          {data.registrations.map((d) => (
            <div
              key={d.day}
              tabIndex={0}
              aria-label={d.day + " · " + d.total + " registrations"}
              data-tip={date(d.day) + " · " + num(d.total)}
            >
              <i style={{ height: Math.max(2, (95 * d.total) / peak) + "%" }} />
            </div>
          ))}
        </div>
        <div className="row ends">
          <p>{date(data.registrations[0].day)}</p>
          <p>{date(last.day)} UTC</p>
        </div>
      </article>
      <RecentScans recent={data.recent} open={open} />
    </div>
  );
}

export function ScanInsights({ data }) {
  if (!data.recent) return <p>Update the API to see scan insights.</p>;
  return (
    <div className="insights scans">
      <article>
        <h2>Most matched ingredients</h2>
        <p>
          Counted once per completed scan, including precautionary mentions.
        </p>
        {!data.ingredients.length && (
          <p className="note">No matched ingredients in this period.</p>
        )}
        {data.ingredients.map((i) => (
          <div key={i.slug} className="rank">
            <div className="row">
              <span>{i.canonical_name}</span>
              <b>{num(i.scans)}</b>
            </div>
            <div>
              <i
                style={{
                  width: (100 * i.scans) / data.ingredients[0].scans + "%",
                }}
              />
            </div>
          </div>
        ))}
      </article>
      <RecentScans recent={data.recent} />
    </div>
  );
}

function RecentScans({ recent = [], open }) {
  const [outcome, select] = useState("");
  const [flagged, setFlagged] = useState(false);
  const rows = open
    ? recent.slice(0, 4)
    : recent.filter((row) =>
        (!outcome || row.safety_result === outcome) &&
        (!flagged || row.is_low_confidence),
      );
  return (
    <article>
      <div className="row ends">
        <h2>Recent scans</h2>
        {!open && (
          <select
            className="outcomeFilter"
            aria-label="Filter recent scans"
            value={outcome}
            onChange={(e) => select(e.target.value)}
          >
            <option value="">All results</option>
            <option value="safe">Safe</option>
            <option value="caution">Caution</option>
            <option value="unsafe">Unsafe</option>
          </select>
        )}
        {open && (
          <button className="detailsButton" onClick={() => open("scans")}>
            View activity <ArrowRight />
          </button>
        )}
      </div>
      {open ? (
        <p>Latest four completed scans in this period.</p>
      ) : (
        <div className="recentFilters row">
          <button
            className="outline"
            aria-pressed={flagged}
            onClick={() => setFlagged(!flagged)}
          >
            Low confidence only
          </button>
          <p role="status">{rows.length} of {recent.length} recent scans · Up to 10</p>
        </div>
      )}
      {!rows.length ? (
        <p className="note">
          {recent.length
            ? "No matching recent scans."
            : "No completed scans in this period."}
        </p>
      ) : (
        <div className="scroll">
          <table aria-label="Recent completed scans">
            <thead>
              <tr>
                <th>Time (UTC)</th>
                <th>Result</th>
                <th>Low confidence</th>
                <th>Duration</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td>
                    {new Date(r.scanned_at)
                      .toISOString()
                      .slice(5, 19)
                      .replace("T", " ")}
                  </td>
                  <td>
                    <span className="row outcomeLabel">
                      <i
                        style={{
                          background: "var(--" + r.safety_result + ")",
                        }}
                      />
                      {r.safety_result}
                    </span>
                  </td>
                  <td>
                    {r.is_low_confidence == null ? "—" : r.is_low_confidence ? "Yes" : "No"}
                  </td>
                  <td>
                    {r.processing_ms == null
                      ? "—"
                      : num(r.processing_ms) + " ms"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </article>
  );
}
