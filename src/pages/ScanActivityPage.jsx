import { ScanInsights } from "../components/Insights";
import React, { useState } from "react";
import { ArrowUpDown } from "lucide-react";
import { num } from "../utils/format";
export default function ScanActivityPage({ data }) {
  const { daily } = data;
  const [sort, set] = useState(["day", -1]);
  const [key, dir] = sort;
  const rows = [...daily].sort(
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
        <div className="scroll">
          <table>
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
                    key={k}
                    aria-sort={
                      key === k
                        ? dir === 1
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                  >
                    <button onClick={() => set([k, k === key ? -dir : -1])}>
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
              {rows.map((d) => (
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
      </article>
    </>
  );
}
