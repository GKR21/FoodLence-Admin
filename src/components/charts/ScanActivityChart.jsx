import React, { useState } from "react";
import { date, num } from "../../utils/format";
export default function ScanActivityChart({ daily }) {
  const [point, hover] = useState(null);
  const [metric, setMetric] = useState("scans");
  const options = { scans: "Completed", low_confidence: "Low confidence" };
  const step = Math.max(
    1,
    Math.ceil(Math.max(...daily.map((d) => d[metric])) / 4),
  );
  const xpos = (i) => (100 * i) / Math.max(1, daily.length - 1);
  const ypos = (d) => 100 - (25 * d[metric]) / step;
  const line = daily.map((d, i) => xpos(i) + "," + ypos(d)).join(" ");
  const active = daily[point];
  const ticks = Array.from({ length: 7 }, (_, n) =>
    Math.round((n * (daily.length - 1)) / 6),
  );
  return (
    <article className={"trend " + metric}>
      <div className="row">
        <h2>Scan activity</h2>
        <div className="series row" role="group" aria-label="Chart series">
          {Object.entries(options).map(([key, label]) => (
            <button
              key={key}
              aria-pressed={metric === key}
              onClick={() => setMetric(key)}
            >
              {label}
            </button>
          ))}
        </div>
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
              aria-label={
                date(d.day) +
                ", " +
                d[metric] +
                " " +
                options[metric].toLowerCase() +
                " scans"
              }
              onPointerEnter={() => hover(i)}
              onPointerLeave={() => hover(null)}
              onFocus={() => hover(i)}
              onBlur={() => hover(null)}
              onClick={() => hover(i)}
            >
              <i style={{ top: ypos(d) + "%" }} />
            </button>
            {ticks.includes(i) && (
              <span
                className={ticks.indexOf(i) % 2 ? "tick minor" : "tick"}
                style={{ left: xpos(i) + "%" }}
              >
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
            {date(active.day)} · {num(active[metric])} scans
          </output>
        )}
      </div>
    </article>
  );
}
