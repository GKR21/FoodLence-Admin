import React, { useState } from "react";
import { date, num } from "../../utils/format";
export default function ScanActivityChart({ daily }) {
  const [point, hover] = useState(null);
  const step = Math.max(
    1,
    Math.ceil(Math.max(...daily.map((d) => d.scans)) / 4),
  );
  const xpos = (i) => (100 * i) / (daily.length - 1);
  const ypos = (d) => 100 - (25 * d.scans) / step;
  const line = daily.map((d, i) => xpos(i) + "," + ypos(d)).join(" ");
  const active = daily[point];
  return (
    <article className="trend">
      <div className="row">
        <h2>Scan activity</h2>
        <span className="key">
          <i />
          Completed
        </span>
      </div>
      <div className="graph">
        {[0, 1, 2, 3, 4].map((n) => (
          <div key={n} className="gridline" style={{ bottom: n * 25 + "%" }}>
            <span>{num(n * step)}</span>
          </div>
        ))}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="fill" x2="0" y2="1">
              <stop stopColor="var(--accent)" stopOpacity=".28" />
              <stop offset="1" stopColor="var(--accent)" stopOpacity=".01" />
            </linearGradient>
          </defs>
          <polygon points={"0,100 " + line + " 100,100"} fill="url(#fill)" />
          <polyline
            points={line}
            fill="none"
            vectorEffect="non-scaling-stroke"
            stroke="var(--accent)"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        </svg>
        {daily.map((d, i) => (
          <React.Fragment key={d.day}>
            <button
              className="point"
              style={{ left: xpos(i) + "%", width: 100 / daily.length + "%" }}
              aria-label={date(d.day) + ", " + d.scans + " completed scans"}
              onPointerEnter={() => hover(i)}
              onPointerLeave={() => hover(null)}
              onFocus={() => hover(i)}
              onBlur={() => hover(null)}
              onClick={() => hover(i)}
            >
              <i style={{ top: ypos(d) + "%" }} />
            </button>
            {(daily.length === 7 || i % 6 === 0 || i === daily.length - 1) && (
              <span className="tick" style={{ left: xpos(i) + "%" }}>
                {date(d.day)}
              </span>
            )}
          </React.Fragment>
        ))}
        {active && (
          <output
            style={{
              left: Math.min(84, Math.max(16, xpos(point))) + "%",
              top: ypos(active) + "%",
            }}
          >
            {date(active.day)} · {num(active.scans)} scans
          </output>
        )}
      </div>
    </article>
  );
}
