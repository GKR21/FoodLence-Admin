import React from "react";
import { ArrowRight } from "lucide-react";
import { date, num } from "../utils/format";

function comparison(value, previous) {
  if (!previous)
    return previous === 0
      ? "Previous period had zero"
      : "Comparison unavailable";
  const change = (100 * (value - previous)) / previous;
  return (change > 0 ? "+" : "") + change.toFixed(1) + "% vs previous period";
}

export function Growth({ data, open }) {
  if (!data.registrations)
    return <p className="note">Update the API to see registration trends.</p>;
  const total = data.registrations.reduce((s, d) => s + d.total, 0);
  const peak = Math.max(1, ...data.registrations.map((d) => d.total));
  const scans = data.daily.reduce((s, d) => s + d.scans, 0);
  const last = data.registrations.at(-1);
  return (
    <div className="insights">
      <article>
        <h2>Mobile registrations</h2>
        <div className="stat row">
          <b>{num(total)}</b>
          <p>{comparison(total, data.previous.registrations)}</p>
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
      <article className="comparison">
        <h2>Scan volume</h2>
        <div className="stat row">
          <b>{num(scans)}</b>
          <p>{comparison(scans, data.previous.scans)}</p>
        </div>
        <p>
          {num(data.previous.scans)} completed scans in the previous period.
          Both periods cover the same duration, including today’s partial UTC
          day.
        </p>
        <button className="outline" onClick={() => open("scans")}>
          Explore scans <ArrowRight />
        </button>
      </article>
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
      <article>
        <h2>Recent scans</h2>
        <p>Latest 10 completed scans within the selected period.</p>
        {!data.recent.length ? (
          <p className="note">No completed scans in this period.</p>
        ) : (
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Time (UTC)</th>
                  <th>Result</th>
                  <th>Low confidence</th>
                  <th>Duration</th>
                </tr>
              </thead>
              <tbody>
                {data.recent.map((r, i) => (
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
                    <td>{r.is_low_confidence ? "Yes" : "No"}</td>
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
    </div>
  );
}
