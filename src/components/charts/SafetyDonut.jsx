import React from "react";
import { num, ratio } from "../../utils/format";
export default function SafetyDonut({ sum, total }) {
  const list = ["safe", "caution", "unsafe"].map((name) => [name, sum(name)]);
  const other = total - list.reduce((s, [, n]) => s + n, 0);
  if (other > 0) list.push(["other", other]);
  let angle = 0;
  const stops = list.map(([key, n]) => {
    const start = angle;
    angle += (360 * n) / (total || 1);
    return "var(--" + key + ") " + start + "deg " + angle + "deg";
  });
  return (
    <article>
      <h2>Safety results</h2>
      <div
        className="ring"
        style={{
          background: total
            ? "conic-gradient(" + stops.join(",") + ")"
            : "var(--border)",
        }}
      >
        <div>
          <strong>{num(total)}</strong>
          {total ? "Total scans" : "No scans"}
        </div>
      </div>
      {list.map(([key, n]) => (
        <div className="outcome row" key={key}>
          <i style={{ background: "var(--" + key + ")" }} />
          {key}
          <b>{num(n)}</b>
          <span>{ratio(n, total)}</span>
        </div>
      ))}
    </article>
  );
}
